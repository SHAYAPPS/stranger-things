// The small things that say which day it is before anybody does: a stack of posters, crosses on a map, a drawing, an empty hanger.
import * as THREE from 'three';
import { E } from '../../core/engine';
import type { World } from '../../core/world';
import { canvas, PI, rng, TAU } from '../../core/util';
import { mat } from '../../gfx/materials';
import { canvasTex } from '../../gfx/textures';
import { missing } from '../../kit/signs';
import { onSlope, slats } from './attic';
import { F, LoftV, PIECE, RAFTERS } from './plan';
import { M } from './mats';
import { hand, onMap, stick } from './paper';
type G = CanvasRenderingContext2D;
/** wax crayon: every line twice, never in the same place */
const crayon = (g: G, c: string, w: number, p: number[][], r: () => number) => {
  g.strokeStyle = c;
  g.lineCap = g.lineJoin = 'round';
  for (let k = 0; k < 2; k++) {
    g.lineWidth = w * (0.8 + 0.35 * r());
    g.globalAlpha = 0.72;
    g.beginPath();
    p.forEach(([x, y], i) => {
      const X = x + (r() - 0.5) * w * 0.7,
        Y = y + (r() - 0.5) * w * 0.7;
      if (i) g.lineTo(X, Y);
      else g.moveTo(X, Y);
    });
    g.stroke();
  }
  g.globalAlpha = 1;
};
const ring = (x: number, y: number, a: number, b = a, n = 18) =>
  Array.from({ length: n + 2 }, (_, i) => [x + Math.sin((i / n) * TAU) * a, y - Math.cos((i / n) * TAU) * b]);
let sheet: THREE.Texture | null = null;
/** one picture for all of them: his own poster, corrected, and two drawings on the backs of others. Drawn once */
const drawn = () => (sheet ??= draw());
function draw() {
  const [cv, g] = canvas(1024, 512),
    r = rng(14);
  /* the poster: he has been given a better hat, and the big word has been dealt with */
  g.drawImage((missing().image as any) ?? cv, 0, 0, 360, 480);
  crayon(g, '#b8402e', 9, [[34, 58], [120, 44], [210, 60], [326, 46]], r); // prettier-ignore
  crayon(g, '#b8402e', 9, [[40, 40], [150, 62], [322, 60]], r); // prettier-ignore
  g.save();
  g.translate(180, 318);
  g.rotate(-0.05);
  g.fillStyle = 'rgba(239,230,207,.94)';
  g.fillRect(-150, -30, 300, 56);
  hand(g, 'toby', 'NOT ANY MORE', 0, 0, 40, { align: 'center', col: '#2f6a4a' });
  g.restore();
  crayon(g, '#3f7a48', 13, [[128, 150], [134, 112], [180, 92], [226, 112], [232, 150], [128, 150]], r); // prettier-ignore
  crayon(g, '#3f7a48', 11, [[140, 140], [180, 112], [220, 142], [160, 128], [205, 126]], r); // prettier-ignore
  crayon(g, '#d99a34', 9, ring(180, 82, 11), r);
  crayon(g, '#b8402e', 5, [[160, 226], [172, 238], [190, 239], [202, 226]], r); // prettier-ignore
  /* the back of one: everybody. Five, a very small dog, and a tall one who is still only an outline */
  const back = (x: number, w: number, h: number) => {
    g.fillStyle = '#f0e8d4';
    g.fillRect(x, 0, w, h);
    g.save();
    g.beginPath();
    g.rect(x, 0, w, h);
    g.clip();
    /* the print shows through, the wrong way round */
    g.globalAlpha = 0.07;
    g.translate(x + w, 0);
    g.scale(-w / 360, h / 480);
    g.drawImage((missing().image as any) ?? cv, 0, 0, 360, 480);
    g.restore();
    g.globalAlpha = 1;
  };
  back(366, 330, 248);
  const who: [number, number, string, string][] = [
    [404, 1, '#c8502c', '#7a4a2a'],
    [452, 0.8, '#3f7a48', '#c89a5a'],
    [500, 1, '#2f5a8a', '#1c1612'],
    [546, 0.92, '#c0a274', '#a06a34'],
    [648, 1.35, '#4a5a4a', '#4a3a2a'],
  ];
  for (const [x, k, c, hair] of who) {
    const y0 = 206,
      hY = y0 - 104 * k;
    crayon(g, c, 13, [[x, y0 - 40], [x, y0 - 82 * k]], r); // prettier-ignore
    crayon(g, c, 7, [[x - 17, y0 - 52 * k], [x, y0 - 74 * k], [x + 17, y0 - 52 * k]], r); // prettier-ignore
    crayon(g, '#3a3f50', 7, [[x - 9, y0], [x, y0 - 42], [x + 9, y0]], r); // prettier-ignore
    crayon(g, '#8a5a3a', 4, ring(x, hY, 14, 15, 12), r);
    crayon(g, hair, 8, [[x - 13, hY - 4], [x - 4, hY - 16], [x + 8, hY - 15], [x + 14, hY - 3]], r); // prettier-ignore
  }
  /* Wren has a collar and two ribbons, and they have to be the right red */
  for (const x of [530, 562]) crayon(g, '#7a2a34', 6, [[x - 2, 108], [x + 2, 116]], r); // prettier-ignore
  crayon(g, '#7a2a34', 6, [[538, 132], [554, 131]], r); // prettier-ignore
  crayon(g, '#b0a890', 4, ring(598, 206 - 104 * 1.22, 14, 15, 12), r);
  crayon(g, '#b0a890', 4, [[598, 206 - 90 * 1.22], [580, 158], [576, 206], [620, 206], [616, 158], [598, 206 - 90 * 1.22]], r); // prettier-ignore
  crayon(g, '#8a6a44', 9, [[424, 204], [440, 200], [446, 206]], r); // prettier-ignore
  crayon(g, '#d99a34', 6, ring(660, 30, 17), r);
  crayon(g, '#6a8a5a', 6, [[372, 214], [450, 211], [540, 215], [690, 211]], r); // prettier-ignore
  /* the back of another: ten lamps, and one. The ten have moths */
  back(702, 318, 248);
  for (let i = 0; i < 11; i++) {
    const x = 724 + i * 27.4,
      y = 92 + 9 * Math.sin(i * 1.3),
      odd = i === 7;
    crayon(g, '#4a4038', 5, [[x, 196], [x, y]], r); // prettier-ignore
    crayon(g, odd ? '#c8d8e8' : '#e0a52c', 9, ring(x, y - 10, 7, 8, 8), r);
    if (!odd)
      for (let k = 0; k < 4; k++) {
        const a = r() * TAU,
          d = 17 + r() * 9;
        crayon(g, '#7a6a58', 3, [[x + Math.sin(a) * d - 3, y - 12 + Math.cos(a) * d - 2], [x + Math.sin(a) * d, y - 10 + Math.cos(a) * d], [x + Math.sin(a) * d + 3, y - 12 + Math.cos(a) * d - 2]], r); // prettier-ignore
      }
    else crayon(g, '#b8402e', 6, [[x - 14, y - 26], [x + 13, y + 6]], r); // prettier-ignore
  }
  hand(g, 'toby', 'NOT THIS ONE', 906, 226, 21, { align: 'center', col: '#b8402e' });
  return canvasTex(cv);
}
/** where they are on it */
const ON = { poster: [0, 0, 360, 480], family: [366, 0, 330, 248], lamps: [702, 0, 318, 248] },
  part = ([x, y, w, h]: number[]) => [x / 1024, 1 - (y + h) / 512, (x + w) / 1024, 1 - y / 512] as [number, number, number, number];
export function days(w: World, v: LoftV) {
  const b = w.b,
    r = rng(1986);
  /** flat on something, the top of it towards yaw */
  const flat = (x: number, y: number, z: number, yaw: number, f: () => void) => {
    b.push().t(x, y, z).ry(yaw).rx(-PI / 2); // prettier-ignore
    f();
    b.pop();
  };
  if (v === 'tue' || v === 'sat') {
    /* forty of them, less the ones that are up. June typed it, Dez did the ruling, and nobody liked the photograph */
    const n = v === 'tue' ? 7 : 2,
      x = -2.13,
      z = 1.93;
    b.use(M.paint(), '#e6dcc2');
    for (let i = 0; i < n; i++) {
      b.push().t(x + r.r(-0.006, 0.006), F + 0.42 + i * 0.0045, z).ry(1.9 + r.r(-0.05, 0.05)); // prettier-ignore
      b.box(0, 0, 0, 0.216, 0.0042, 0.288);
      b.pop();
    }
    if (v === 'tue') {
      const t = missing();
      b.use(mat(null, { map: t, rough: 0.85, key: 'ps' + t.uuid }));
      flat(x, F + 0.42 + n * 0.0045 + 0.001, z, 1.93, () => b.pic(0, 0, 0, 0.21, 0.28));
      /* a stapler, and a roll of tape round nobody's wrist */
      b.use(M.steel(), '#8a9298');
      b.push().t(-1.82, F + 0.42, 1.93).ry(0.25); // prettier-ignore
      b.box(0, 0, 0, 0.035, 0.012, 0.16, { r: 0.004 });
      b.push().t(0, 0.02, -0.06).rx(-0.16); // prettier-ignore
      b.box(0, 0, 0.07, 0.03, 0.022, 0.15, { r: 0.006 });
      b.pop();
      b.pop();
    }
  }
  if (v === 'tue') {
    /* what has been looked at already. The rest of the map is the problem */
    onSlope(b, 1, 2.72, -2.72, () => {
      b.use(M.paint(), '#b8301e');
      for (const [X, Y] of [[-84, 26], [-48, 26], [-30, 26], [-12, 26], [7, 26], [-54, -24.7], [-34.4, -24.7], [-7, -24.7], [34, -24.7], [-44, 0.7], [-16, 0.7], [12.6, 0.7], [-80.6, -12]]) {
        const [a, e] = onMap(X, Y),
          x = (a - 0.5) * 0.98,
          y = (0.5 - e) * 0.68,
          s = 0.013 + r() * 0.004;
        b.bar(x - s, y - s, 0.0035, x + s, y + s, 0.0035, 0.0016, 4);
        b.bar(x - s, y + s, 0.0035, x + s, y - s, 0.0035, 0.0016, 4);
      } // prettier-ignore
      /* and one place nobody wants to say out loud: twice round, in pencil */
      const [a, e] = onMap(12, 66);
      b.use(M.dark(), '#3a3630');
      for (const k of [1, 1.13])
        b.tube(
          ring((a - 0.5) * 0.98, (0.5 - e) * 0.68, 0.062 * k, 0.05 * k, 20).map(([x, y]) => [x, y, 0.0035]),
          0.0011,
          4,
          false,
        );
    });
    /* two flashlights with their batteries taken out and put back the right way round, and a coil of rope */
    for (const [x, z, a] of [[3.38, -3.12, 0.3], [3.47, -3.19, 0.12]] as [number, number, number][]) {
      b.push().t(x, F + 0.7365, z).ry(a).rx(PI / 2); // prettier-ignore
      b.use(M.paint(), '#2f4a5a');
      b.cyl(0, -0.07, 0, 0.018, 0.018, 0.14, 12);
      b.use(M.chrome(), '#c0bcb0');
      b.lathe(0, 0.07, 0, [[0.018, 0], [0.03, 0.03], [0.03, 0.045], [0.001, 0.044]], 14); // prettier-ignore
      b.pop();
    } // prettier-ignore
  }
  if (v === 'sat' || v === 'week') {
    const m = mat(null, { map: drawn(), rough: 0.9, key: 'loft-drawn', side: THREE.DoubleSide });
    b.use(m);
    if (v === 'sat') {
      /* on the rug, with the crayons still there */
      flat(-0.2, F + 0.0195, 2.62, PI - 0.35, () => b.pic(0, 0, 0, 0.29, 0.218, ...part(ON.family)));
      flat(0.12, F + 0.0205, 2.86, PI + 0.25, () => b.pic(0, 0, 0, 0.29, 0.226, ...part(ON.lamps)));
      flat(-2.13, F + 0.4305, 1.93, 1.95, () => b.pic(0, 0, 0, 0.21, 0.28, ...part(ON.poster)));
      const col = ['#b8402e', '#3f7a48', '#e0a52c', '#2f5a8a', '#4a4038'];
      col.forEach((c, i) => {
        b.push().t(-0.02 + r.r(-0.2, 0.22), F + 0.0245, 2.72 + r.r(-0.16, 0.12)).ry(r.r(0, 6)).rx(PI / 2); // prettier-ignore
        b.use(M.paint(), c);
        b.cyl(0, -0.03, 0, 0.0048, 0.0048, 0.055 - i * 0.005, 8);
        b.pop();
      });
    } else {
      /* on the west post, at the height of whoever hung it, and the drawings either side of the window where the notes were */
      b.push().t(-1.3, F + 1.13, RAFTERS[3] + 0.069).rz(0.03); // prettier-ignore
      b.pic(0, 0, 0, 0.225, 0.3, ...part(ON.poster));
      b.use(M.chrome(), '#c8b070');
      b.sphere(0, 0.135, 0.003, 0.006, 0.006, 0.004, 8, 5);
      b.pop();
      b.use(m);
      onSlope(b, -1, 3.3, -2.35, () => b.pic(0, 0, 0, 0.34, 0.255, ...part(ON.family)));
      onSlope(b, -1, 3.36, -1.62, () => b.pic(0, 0, 0, 0.3, 0.234, ...part(ON.lamps)));
    }
  }
  if (v === 'week') {
    /* on the lace, by the shoulder */
    w.obj.moth = sitter(w, [-1.475, F + 1.655, -4.028], { yaw: 0.12, lean: -0.12 });
    /* the rest of the pieces wait in an apple crate. He has written on it how many */
    slats(b, -0.62, F, 3.34, 0.25, 0.42, 0.22, 0.3, '#b8945f');
    b.push().t(-0.62, F, 3.34).ry(0.25); // prettier-ignore
    b.use(M.paint());
    for (let i = 0; i < 46; i++) {
      b.col(['#efe6d0', '#1c1a18', '#b8402e', '#4a8a68', '#c9a878', '#4a6a9a', '#e0b13c'][i % 7]);
      b.push().t(r.r(-0.17, 0.17), 0.12 + 0.05 * r() + (i / 46) * 0.03, r.r(-0.11, 0.11)).ry(r.r(0, 6)).rx(r.r(-0.5, 0.5)); // prettier-ignore
      b.box(0, 0, 0, PIECE.w, PIECE.d, PIECE.h);
      b.pop();
    }
    b.push().t(0, 0.105, -0.1515).ry(PI); // prettier-ignore
    stick(b, 'count', 0, 0, 0, 0.3, -0.03);
    b.pop();
    b.pop();
    w.phys.box(-0.62, 3.34, 0.42, 0.3, F, F + 0.24, 0.25, { nocam: true });
  }
}
/** one moth, sitting. It opens its wings when it feels like it, and does not mind you. `stir()`: now */
export interface Sitter {
  p: THREE.Vector3;
  stir(): void;
}
let wing: THREE.MeshStandardMaterial | null = null;
function wingMat() {
  if (wing) return wing;
  const [cv, g] = canvas(128, 160);
  /* the right half, head up: a forewing, a hindwing under it, a dark hem and one spot. The same moth as round the lamps */
  const lobe = (x: number, y: number, a: number, b: number, rot: number, c: string, hem: string) => {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.beginPath();
    g.ellipse(0, 0, a, b, 0, 0, TAU);
    g.fillStyle = c;
    g.fill();
    g.clip();
    g.lineWidth = 9;
    g.strokeStyle = hem;
    g.stroke();
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(110,84,54,.5)';
    g.beginPath();
    g.ellipse(-a * 0.12, 0, a * 0.66, b * 0.72, 0, 0, TAU);
    g.stroke();
    g.restore();
  };
  lobe(40, 112, 44, 42, 0.5, '#d6c4a0', '#8a6c48');
  lobe(62, 58, 66, 32, -0.42, '#e6d8b8', '#7a5c3c');
  g.fillStyle = '#5a4028';
  g.beginPath();
  g.arc(78, 50, 8, 0, TAU);
  g.fill();
  g.fillStyle = '#f0e4c8';
  g.beginPath();
  g.arc(78, 50, 3.4, 0, TAU);
  g.fill();
  return (wing = mat(null, { map: canvasTex(cv), alphaTest: 0.4, side: THREE.DoubleSide, rough: 1, vc: false, key: 'loft-wing' }));
}
export function sitter(w: World, at: number[], o: { yaw?: number; lean?: number; size?: number } = {}): Sitter {
  const g = new THREE.Group(),
    k = o.size ?? 0.024,
    geo = new THREE.PlaneGeometry(1, 1.25).translate(0.5, 0, 0),
    W = [1, -1].map((s) => {
      const m = new THREE.Mesh(geo, wingMat());
      m.scale.set(s * k, k, k);
      g.add(m);
      return m;
    }),
    body = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), mat(null, { color: '#b89a70', rough: 1, vc: false, key: 'loft-moth' }));
  body.scale.set(k * 0.13, k * 0.46, k * 0.13);
  g.add(body);
  g.position.set(at[0], at[1], at[2]);
  g.rotation.set(o.lean ?? 0, o.yaw ?? 0, 0.18);
  w.scene.add(g);
  let t = 0,
    next = 2.5,
    c = 1e9;
  const me: Sitter = { p: g.position, stir: () => void ((next = 0), (c = 1e9)) };
  w.ups.push((dt) => {
    g.visible = E.cam.position.distanceToSquared(g.position) < 30;
    t += dt;
    c += dt;
    if (t > next && c > 1.7) {
      c = 0;
      t = 0;
      next = 3 + Math.random() * 6;
    }
    /* half open when it rests; shut, open, shut when it thinks of something */
    const a = c < 1.7 ? 0.42 + 0.72 * Math.sin((c / 1.7) * PI) * (0.6 + 0.4 * Math.cos((c / 1.7) * TAU * 2)) : 0.42 + 0.03 * Math.sin(t * 1.3);
    W[0].rotation.y = -a;
    W[1].rotation.y = a;
  });
  return me;
}
/** dust remembers where a box stood */
export function stood(b: World['b'], x: number, y: number, z: number, yaw: number, W: number, D: number) {
  b.push().t(x, y, z).ry(yaw); // prettier-ignore
  b.use(mat(null, { rough: 1, decal: true, key: 'chalk' }), '#cdbb98');
  for (const s of [1, -1]) {
    b.box(0, 0, s * (D / 2 + 0.006), W + 0.03, 0.0008, 0.016);
    b.box(s * (W / 2 + 0.006), 0, 0, 0.016, 0.0008, D);
  }
  b.pop();
}

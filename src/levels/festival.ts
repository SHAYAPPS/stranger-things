// Lantern Night: strings of paper lanterns, stalls, a stage. Laid over Main Street when the town is built as 'fest'.
import * as THREE from 'three';
import type { World } from '../core/world';
import { mat, glow } from '../gfx/materials';
import type { Flora } from '../kit/flora';
import * as X from '../kit/ext';
import { board, lantern, F } from '../kit/signs';
import { lerp, PI, rng } from '../core/util';
/** strings of paper lanterns, stalls, a stage */
export function festival(w: World, fl: Flora) {
  const b = w.b,
    r = rng(35);
  const lg = new THREE.LatheGeometry(
      [
        [0.05, -0.2],
        [0.09, -0.19],
        [0.135, -0.155],
        [0.17, -0.1],
        [0.186, -0.05],
        [0.19, 0],
        [0.186, 0.05],
        [0.17, 0.1],
        [0.135, 0.155],
        [0.09, 0.19],
        [0.05, 0.2],
      ].map((p) => new THREE.Vector2(p[0], p[1])),
      20,
    ),
    n = 210;
  const im = new THREE.InstancedMesh(lg, glow('#fff', 1.7, { map: lantern() }), n),
    o = new THREE.Object3D(),
    c = new THREE.Color();
  let k = 0;
  w.obj.lanterns = im;
  w.obj.lanternPos = [] as THREE.Vector3[];
  b.use(mat(null, { rough: 0.8, key: 'wire' }), '#1c1712');
  for (let i = 0; i < 21; i++) {
    const x = -58 + i * 5.4,
      p: number[][] = [];
    for (let j = 0; j <= 11; j++) {
      const t = j / 11,
        z = lerp(-20, -4, t),
        y = 5.1 - 1.15 * 4 * t * (1 - t) + 0.2 * Math.sin(i * 2.1);
      p.push([x + 0.6 * Math.sin(i), y, z]);
      if (j > 0 && j < 11 && k < n) {
        o.position.set(x + 0.6 * Math.sin(i), y - 0.27, z);
        o.rotation.y = r() * 6;
        o.scale.setScalar(r.r(0.8, 1.15));
        o.updateMatrix();
        im.setMatrixAt(k, o.matrix);
        im.setColorAt(k, c.set(r.pick(['#ffffff', '#ffd8a8', '#ffc0a0', '#fff0c8'])));
        w.obj.lanternPos.push(o.position.clone());
        k++;
      }
    }
    b.tube(p, 0.009, 3, false);
    if (i % 2 === 0) {
      const l = w.light(x, 3.4, -12 + (i % 4 ? 2.6 : -2.6), '#ffb060', 46, 14, { tag: 'lantern', fl: 'fire', pri: 0.9 });
      void l;
    }
  }
  im.count = k;
  im.instanceMatrix.needsUpdate = true;
  w.scene.add(im);
  w.obj.lanternL = w.lights.filter((l) => l.tag === 'lantern');
  const stall = (x: number, z: number, yaw: number, nm: string, c1: string, c2: string) => {
    b.push().t(x, 0.03, z).ry(yaw);
    b.use(mat('wood'), '#8a6a4a');
    for (const sx of [1, -1]) for (const sz of [1, -1]) b.box(sx * 1.35, 0, sz * 0.75, 0.07, 2.3 + (sz > 0 ? 0 : 0.35), 0.07);
    b.use(mat('plank'), '#a8845c');
    b.box(0, 0.88, 0.62, 2.7, 0.05, 0.6);
    b.use(mat('fabric', { side: THREE.DoubleSide, rough: 0.95 }), c1);
    b.box(0, 0.05, 0.85, 2.7, 0.8, 0.02);
    for (let i = 0; i < 8; i++) {
      b.col(i % 2 ? c1 : c2);
      const a = -1.45 + i * 0.3625;
      b.quad([a, 2.25, 1.05], [a + 0.3625, 2.25, 1.05], [a + 0.3625, 2.72, -0.8], [a, 2.72, -0.8]);
      b.quad([a, 2.05, 1.06], [a + 0.3625, 2.05, 1.06], [a + 0.3625, 2.25, 1.05], [a, 2.25, 1.05]);
    }
    board(b, 0, 2.55, 1.08, 1.9, 0.36, nm, { bg: '#efe2c4', fg: '#2a2217', font: F.mk, frame: null });
    for (let i = 0; i < 7; i++) {
      b.use(mat(null, { rough: 0.6 }), r.pick(['#d9782a', '#a83a2c', '#e8d8b0', '#4a6a5a']));
      const X0 = -1.1 + i * 0.36;
      if (i % 3 === 0) X.pumpkin(b, X0, 0.93, 0.6, 0.11);
      else b.cyl(X0, 0.93, 0.6, 0.06, 0.05, 0.14, 10);
    }
    b.solid(0, 0, 0.2, 2.8, 1.4, 1.4, { nocam: true });
    w.light(0, 2, 0.4, '#ffb868', 13, 6, { tag: 'lantern', fl: 'fire' });
    b.pop();
  };
  stall(-42, -14.9, 0.05, 'Hot cider', '#8c2f24', '#efe2c4');
  stall(-30, -9.0, PI - 0.05, 'Pasties', '#2f5a5a', '#efe2c4');
  stall(-14, -15, 0, 'Ring toss', '#d9a03a', '#efe2c4');
  stall(2, -9.0, PI, 'Donuts', '#7a3a4a', '#efe2c4');
  stall(16, -15, 0.04, 'Paper lanterns', '#c8502f', '#efe2c4');
  b.push()
    .t(68, 0.03, -12)
    .ry(-PI / 2);
  b.use(mat('plank'), '#8a7a62');
  b.box(0, 0, 0, 7, 0.8, 4.4, { solid: true });
  b.use(mat('curtain'), '#7a2a24');
  b.box(0, 0.8, -2.1, 7, 3.2, 0.08);
  board(b, 0, 4.35, -1.9, 6.6, 0.8, '35 Years of Marrow', { bg: '#efe2c4', fg: '#8c2f24' });
  b.pop();
  w.light(66, 3.6, -12, '#ffd090', 32, 12, { tag: 'lantern' });
  void fl;
  w.mark('remote', -50, -12.6, PI / 2, 0.03)
    .mark('stage', 60, -12, PI / 2, 0.03)
    .mark('westend', -61, -12, PI / 2, 0.03);
}

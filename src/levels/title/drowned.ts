// Under the lake: the schoolroom, a sweater over the back of a chair, two pegs side by side, and the way up.
import * as THREE from 'three';
import type { Env, World } from '../../core/world';
import { mat, glow } from '../../gfx/materials';
import { halo, motes, shafts } from '../../gfx/fx';
import { waterCeiling } from '../../gfx/sky';
import { paint, fit, F } from '../../kit/signs';
import { C, canvas, clamp, lerp, PI, rng, smooth, TAU, V } from '../../core/util';
import { canvasTex } from '../../gfx/textures';
import { E } from '../../core/engine';

export const DEEP: Env = {
  bg: '#0a2a30',
  fog: { c: '#12444a', sun: '#2f7a78', d: 0.075, k: 0.02, y: 0, max: 0.985 },
  sun: { c: '#9fe6da', i: 1.9, dir: [0.55, 0.78, 0.3] },
  hemi: { s: '#66b0ae', g: '#1c2c28', i: 0.85 },
  env: 0.35,
  deep: true,
  caus: '#62b6a8',
  wind: 1.2,
  rim: '#2f7a78',
  amb: 'none',
  post: { exposure: 1.16, bloom: 0.72, sat: 1.02, contrast: 1.06, shadow: '#5f8486', high: '#968a68', vig: 0.6, ca: 0.0018 },
};
const knitted = (() => {
  let t: THREE.Texture;
  return () => {
    if (t) return t;
    const [c, g] = canvas(1024, 1024);
    /* across: once round the body, front in the middle. down: neck to hem */
    g.fillStyle = '#e9e4d2';
    g.fillRect(0, 0, 1024, 1024);
    for (const [y, h] of [
      [300, 74],
      [392, 26],
      [820, 74],
      [912, 26],
    ]) {
      g.fillStyle = '#23583e';
      g.fillRect(0, y, 1024, h);
    }
    const s = 1024 / 74;
    for (let j = 0; j < 74; j++)
      for (let i = 0; i < 74; i++) {
        const x = i * s,
          y = j * s;
        g.fillStyle = 'rgba(20,30,26,.2)';
        g.fillRect(x + s * 0.42, y, s * 0.16, s);
        g.fillStyle = 'rgba(255,255,250,.13)';
        g.save();
        g.translate(x + s * 0.25, y + s / 2);
        g.rotate(0.5);
        g.fillRect(-s * 0.12, -s * 0.5, s * 0.24, s);
        g.restore();
        g.save();
        g.translate(x + s * 0.75, y + s / 2);
        g.rotate(-0.5);
        g.fillRect(-s * 0.12, -s * 0.5, s * 0.24, s);
        g.restore();
      }
    t = canvasTex(c);
    t.anisotropy = 4;
    return t;
  };
})();
export function drowned(w: World) {
  const b = w.b,
    r = rng(51);
  w.env = DEEP;
  w.phys.height = () => 0;
  const wall = mat('damp', { bump: 0.6 }),
    old = mat('wood', { rough: 0.9 }),
    trim = '#8fa596';
  /* the room: 9 across, 7 deep, 3.4 high, open windows on the left, the pegs on the far wall */
  b.use(mat('plank'), '#7d7a62');
  b.box(0, -0.06, 0, 9.4, 0.06, 7.4);
  b.use(wall, '#8fa89a');
  b.box(0, 0, -3.66, 9.2, 3.4, 0.12);
  b.box(4.56, 0, 0, 0.12, 3.4, 7.2);
  for (const [x0, x1, y0, y1] of [
    [-3.6, -2.7, 0, 3.4],
    [-1.3, -0.1, 0, 3.4],
    [1.3, 2.5, 0, 3.4],
    [3.1, 3.6, 0, 3.4],
  ])
    b.box(-4.56, y0, (x0 + x1) / 2, 0.12, y1 - y0, x1 - x0);
  for (const z of [-2, 0.6]) {
    b.use(wall, '#8fa89a');
    b.box(-4.56, 0, z, 0.12, 0.95, 1.42);
    b.box(-4.56, 2.85, z, 0.12, 0.55, 1.42);
    b.use(old, trim);
    b.box(-4.5, 0.92, z, 0.2, 0.05, 1.56);
    b.box(-4.52, 1.85, z, 0.05, 0.05, 1.4);
    b.box(-4.52, 0.95, z, 0.05, 1.9, 0.05);
    for (const s of [1, -1]) b.box(-4.5, 0.95, z + s * 0.72, 0.1, 1.95, 0.08);
    b.box(-4.5, 2.85, z, 0.12, 0.1, 1.6);
  }
  b.use(old, '#6f7f6c');
  b.box(0, 0, -3.585, 9, 1.06, 0.03);
  for (let x = -4.4; x < 4.5; x += 0.16) b.box(x, 0, -3.566, 0.012, 1.06, 0.012);
  b.use(old, '#5f6a56');
  b.box(0, 1.06, -3.56, 9, 0.05, 0.07, { r: 0.01 });
  /* desks, one of them over on its side */
  const desk = (x: number, z: number, a: number, tip = 0) => {
    b.push().t(x, 0, z).ry(a).rz(tip);
    b.use(old, '#7a6a4c');
    b.box(0, 0.62, 0.18, 0.6, 0.03, 0.42, { r: 0.008 });
    b.box(0, 0.5, 0.18, 0.54, 0.1, 0.36);
    b.box(0, 0.38, -0.34, 0.5, 0.025, 0.28, { r: 0.008 });
    b.box(0, 0.5, -0.5, 0.5, 0.28, 0.02, { r: 0.006 });
    b.use(mat('rust'), '#8a7360');
    for (const s of [1, -1]) {
      b.bar(s * 0.24, 0, 0.32, s * 0.24, 0.6, 0.1, 0.014);
      b.bar(s * 0.24, 0, -0.46, s * 0.24, 0.5, -0.42, 0.014);
      b.bar(s * 0.24, 0.06, 0.3, s * 0.24, 0.06, -0.46, 0.012);
    }
    b.pop();
  };
  desk(-2.2, -0.7, 0.1);
  desk(-0.7, -1.1, -0.06);
  desk(1.4, -0.9, 0.12);
  desk(2.9, -0.3, -0.2);
  desk(2.4, 1.2, 1.1, 1.42);
  /* the chair */
  const cx = -1.0,
    cz = 1.35;
  b.push().t(cx, 0, cz).ry(0.42);
  b.use(old, '#8a7654');
  b.box(0, 0.43, 0.0, 0.4, 0.03, 0.4, { r: 0.012 });
  for (const s of [1, -1]) {
    b.bar(s * 0.17, 0, 0.17, s * 0.16, 0.44, 0.15, 0.017, 8);
    b.bar(s * 0.18, 0, -0.21, s * 0.17, 0.9, -0.215, 0.018, 8);
  }
  b.box(0, 0.84, -0.215, 0.37, 0.1, 0.022, { r: 0.01 });
  b.box(0, 0.64, -0.212, 0.35, 0.05, 0.018, { r: 0.008 });
  b.bar(-0.17, 0.2, 0.16, 0.17, 0.2, 0.16, 0.01);
  b.bar(-0.17, 0.24, -0.2, 0.17, 0.24, -0.2, 0.01);
  /* a hockey sweater, hung over the back as you hang something up that you are coming back for */
  const wool = mat(null, { map: knitted(), rough: 0.98, side: THREE.DoubleSide, fuzz: 0.4, wind: 0.05, key: 'title-wool' }),
    n = 5,
    cyc = curveOf([
      /* v, half width, half depth, height, forward */
      [0, 0.083, 0.062, 1.015, -0.19],
      [0.04, 0.092, 0.066, 1.0, -0.19],
      [0.1, 0.13, 0.07, 0.975, -0.195],
      [0.19, 0.198, 0.074, 0.938, -0.2],
      [0.27, 0.222, 0.08, 0.88, -0.205],
      [0.45, 0.222, 0.092, 0.74, -0.2],
      [0.7, 0.23, 0.1, 0.53, -0.19],
      [1, 0.238, 0.108, 0.3, -0.18],
    ]);
  b.use(wool, '#ffffff');
  b.surf(
    56,
    34,
    (u, v) => {
      const [hw, hd, y, f] = cyc(v),
        a = (u - 0.5) * TAU,
        s = Math.sin(a),
        c = Math.cos(a),
        q = 1 / Math.pow(Math.pow(Math.abs(s), n * 0.55) + Math.pow(Math.abs(c), n * 0.55), 1 / (n * 0.55)),
        /* the front of the neck dips, and the cloth hangs in folds */
        dip = 0.052 * Math.pow(Math.max(0, c), 2.2) * (1 - smooth(0, 0.22, v)),
        fold = smooth(0.22, 0.6, v) * 0.012 * Math.sin(a * 9 + v * 5) + 0.006 * Math.sin(v * 17 + a * 3) * smooth(0.2, 0.5, v);
      return [s * q * (hw + fold), y - dip - 0.012 * smooth(0.8, 1, v) * Math.sin(a * 4), f + c * q * (hd + fold)];
    },
    { closed: true, flip: true },
  );
  /* ribbed collar */
  b.use(mat(null, { rough: 0.95, side: THREE.DoubleSide, key: 'title-rib', fuzz: 0.4 }), '#23583e');
  b.surf(
    56,
    5,
    (u, v) => {
      const a = (u - 0.5) * TAU,
        s = Math.sin(a),
        c = Math.cos(a),
        dip = 0.052 * Math.pow(Math.max(0, c), 2.2),
        rib = 0.0014 * Math.sin(u * TAU * 40);
      return [s * (0.079 + 0.006 * v + rib), 1.032 - dip - 0.024 * v, -0.19 + c * (0.058 + 0.007 * v + rib)];
    },
    { closed: true, flip: true },
  );
  /* sleeves */
  for (const s of [1, -1]) {
    b.use(wool, '#ffffff');
    b.surf(
      18,
      16,
      (u, v) => {
        const a = u * TAU,
          R = lerp(0.064, 0.044, v),
          x = s * (0.196 + 0.052 * Math.sin(v * 1.5)),
          y = 0.915 - v * 0.55,
          z = -0.2 + 0.06 * v * v + 0.01 * Math.sin(v * 9);
        return [x + Math.sin(a) * R * 0.72, y + 0.02 * Math.cos(a), z + Math.cos(a) * R];
      },
      { closed: true, us: 0.4 },
    );
  }
  /* the name his mother sewed in */
  const lb = paint('title-toby', 512, 190, (g, W, H) => {
    g.fillStyle = '#f0ebdc';
    g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(120,130,120,.35)';
    g.lineWidth = 1.5;
    for (let i = 0; i < W; i += 5) (g.beginPath(), g.moveTo(i, 0), g.lineTo(i, H), g.stroke());
    g.setLineDash([13, 9]);
    g.strokeStyle = '#a8432c';
    g.lineWidth = 5;
    g.strokeRect(14, 14, W - 28, H - 28);
    g.setLineDash([]);
    g.fillStyle = '#1d3a63';
    fit(g, 'Toby', W / 2, H * 0.52, W * 0.74, 138, F.mk);
  });
  lb.anisotropy = 8;
  b.use(mat(null, { map: lb, rough: 0.9, side: THREE.DoubleSide, nodeep: true, key: 'title-toby' }));
  b.push().t(0, 0.989, -0.2415).rx(-0.16);
  b.pic(0, 0, 0, 0.078, 0.029);
  w.obj.toby = b.world(0, 0, 0);
  b.pop();
  w.obj.rim = b.world(0.07, 1.035, -0.16);
  b.pop();
  /* two pegs, side by side: whose they were is written over them */
  const py = 1.36,
    pz = -3.6;
  b.use(old, '#6a5c42');
  b.box(0.2, py, pz + 0.012, 3.6, 0.16, 0.024, { r: 0.006 });
  const names: [number, string, string | null][] = [
    [-1.2, 'Walter', 'cap'],
    [-0.62, 'Inga', null],
    [0, 'Ada V.', null],
    [0.42, 'Wren', 'mitten'],
    [1.02, 'Tauno', null],
    [1.6, 'Peter', null],
  ];
  names.forEach(([x, n, what], i) => {
    const near = n === 'Ada V.' || n === 'Wren',
      t = paint('title-peg' + n, 384, 190, (g, W, H) => {
        g.fillStyle = '#e6e2cc';
        g.fillRect(0, 0, W, H);
        g.strokeStyle = '#7a8a78';
        g.lineWidth = 6;
        g.strokeRect(9, 9, W - 18, H - 18);
        g.save();
        g.fillStyle = near ? '#22303a' : 'rgba(60,76,80,.35)';
        g.translate(W * 0.5, H * 0.46);
        g.rotate(n === 'Wren' ? -0.03 : 0.015);
        fit(g, n, 0, 0, W * 0.76, n === 'Wren' ? 118 : 104, F.mk);
        g.restore();
        /* before you can read you find your place by the picture */
        if (n === 'Wren') {
          g.fillStyle = '#7a4a2c';
          g.beginPath();
          g.ellipse(W * 0.5, H * 0.82, 21, 12, -0.15, 0, TAU);
          g.fill();
          g.beginPath();
          g.moveTo(W * 0.5 + 16, H * 0.8);
          g.lineTo(W * 0.5 + 34, H * 0.67);
          g.lineTo(W * 0.5 + 26, H * 0.84);
          g.fill();
          g.beginPath();
          g.arc(W * 0.5 - 18, H * 0.775, 9, 0, TAU);
          g.fill();
          g.strokeStyle = '#7a4a2c';
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(W * 0.5 - 26, H * 0.775);
          g.lineTo(W * 0.5 - 38, H * 0.765);
          g.moveTo(W * 0.5, H * 0.87);
          g.lineTo(W * 0.5 + 2, H * 0.93);
          g.stroke();
        } else if (n === 'Ada V.') {
          g.strokeStyle = '#a03c28';
          g.lineWidth = 4;
          g.beginPath();
          g.arc(W * 0.5 - 20, H * 0.83, 12, 0, TAU);
          g.moveTo(W * 0.5 + 32, H * 0.83);
          g.arc(W * 0.5 + 20, H * 0.83, 12, 0, TAU);
          g.moveTo(W * 0.5 - 20, H * 0.83);
          g.lineTo(W * 0.5 - 6, H * 0.72);
          g.lineTo(W * 0.5 + 12, H * 0.72);
          g.lineTo(W * 0.5 + 20, H * 0.83);
          g.stroke();
        }
      });
    t.anisotropy = 8;
    b.use(old, '#8a7a56');
    b.box(x, py + 0.2, pz + 0.004, 0.27, 0.142, 0.012, { r: 0.004 });
    b.use(mat(null, { map: t, rough: 0.9, nodeep: near, key: 'title-peg' + n, decal: true }));
    b.pic(x, py + 0.271, pz + 0.0168, 0.244, 0.12);
    b.use(mat(null, { rough: 0.45, metal: 0.6, key: 'title-hook' }), '#8a7a4e');
    b.cyl(x, py + 0.05, pz + 0.024, 0.021, 0.021, 0.0, 12);
    b.tube(
      [
        [x, py + 0.09, pz + 0.02],
        [x, py + 0.085, pz + 0.07],
        [x, py + 0.055, pz + 0.082],
        [x, py + 0.05, pz + 0.1],
        [x, py + 0.075, pz + 0.108],
      ],
      0.0062,
      8,
    );
    b.sphere(x, py + 0.082, pz + 0.108, 0.0105, 0.0105, 0.0105, 10, 8);
    b.tube(
      [
        [x, py + 0.05, pz + 0.022],
        [x, py + 0.02, pz + 0.05],
        [x, py + 0.028, pz + 0.066],
      ],
      0.005,
      8,
    );
    if (what === 'cap') {
      b.use(mat('fabric'), '#4c5c54');
      b.sphere(x, py + 0.02, pz + 0.1, 0.1, 0.05, 0.1, 16, 8);
    }
    void i;
  });
  /* one mitten on a cord. The cord was so that she would not lose them */
  const M = new THREE.Group();
  {
    const q = new (b.constructor as any)();
    q.use(mat(null, { rough: 0.95, key: 'title-cord' }), '#8c3a30');
    q.tube(
      [
        [0, 0.012, 0],
        [0.012, -0.06, 0.004],
        [-0.004, -0.13, 0.006],
        [0.002, -0.185, 0.004],
      ],
      0.0026,
      6,
    );
    q.tube(
      [
        [0, 0.012, 0],
        [-0.02, -0.02, 0.012],
        [-0.034, -0.1, 0.01],
        [-0.03, -0.16, 0.012],
        [-0.044, -0.22, 0.016],
      ],
      0.0026,
      6,
    );
    const red = mat(null, { rough: 0.98, fuzz: 0.7, nodeep: true, key: 'title-mitten' });
    q.use(red, '#b8342a');
    q.surf(
      22,
      16,
      (u: number, v: number) => {
        const a = u * TAU,
          R = 0.041 * Math.pow(Math.sin(clamp(0.16 + v * 0.84) * PI), 0.45) * (v < 0.22 ? 0.82 : 1);
        return [Math.sin(a) * R, -0.185 - v * 0.15, 0.004 + Math.cos(a) * R * 0.48 + 0.0012 * Math.sin(v * 90)];
      },
      { closed: true, flip: true },
    );
    q.push().t(0.036, -0.245, 0.004).rz(0.75);
    q.sphere(0, 0, 0, 0.0165, 0.034, 0.014, 14, 10);
    q.pop();
    q.use(red, '#efe6d0');
    for (const y of [-0.192, -0.214])
      q.tube(
        Array.from({ length: 19 }, (_, k) => [Math.sin((k / 18) * TAU) * 0.0335, y, 0.004 + Math.cos((k / 18) * TAU) * 0.0165]),
        0.0042,
        5,
        false,
      );
    q.build(M);
  }
  M.position.set(0.42, py + 0.05, pz + 0.098);
  w.scene.add(M);
  w.obj.mitten = M;
  w.ups.push((_d, t) => {
    M.rotation.z = 0.1 * Math.sin(t * 0.9) + 0.05 * Math.sin(t * 1.7 + 1);
    M.rotation.x = -0.12 + 0.07 * Math.sin(t * 0.7 + 2);
  });
  w.obj.pegs = V(0.21, py + 0.2, pz + 0.05);
  /* light from above, silt, and the surface with the lamps of a street in it */
  const sh = shafts(9, [-7.5, -3, -1.5, 3], -1, 9, '#8fe0d0', 0.2, 5);
  w.scene.add(sh);
  const beam = shafts(5, [-3.6, -2.6, 0.2, 2], -0.5, 5, '#a8f0de', 0.16, 11);
  w.scene.add(beam);
  const si = motes(Math.round(520 * E.q.dens), [6, 3.6, 6], {
    c: '#bfe8d8',
    size: 0.013,
    vel: [0.02, 0.012, 0.015],
    swirl: 0.5,
    kind: 'silt',
    add: true,
    op: 0.55,
  });
  w.scene.add(si);
  w.obj.silt = si;
  const top = waterCeiling(9.5, 90, '#3f9a92', [-8, 1]);
  w.scene.add(top);
  /* seen from below, a street full of light bulbs is only a colour that will not hold still */
  const warm = new THREE.Group();
  for (let i = 0; i < 26; i++) {
    const h = halo(i % 4 ? '#ffb45a' : '#ff6a3a', r.r(0.9, 2.6), 0.5);
    h.position.set(-8 + r.r(-5, 5), 9.3 + r() * 0.2, 0.6 + r.r(-3.4, 3.4));
    h.scale.y *= 0.42;
    warm.add(h);
  }
  warm.visible = false;
  w.scene.add(warm);
  w.obj.warm = warm;
  w.light(-3.6, 2.2, 0.8, '#9ff0e0', 6, 6, {});
  w.light(-0.7, 1.5, 1.9, '#bff4e4', 0.9, 2.2, {});
  w.light(0.2, 1.75, -2.75, '#c4f4e2', 1.3, 2.4, {});
  w.key = { p: V(-6.2, 4.6, 2.6), t: V(-0.8, 0.7, 0.9), c: '#c2fff0', i: 130, ang: 0.5, r: 16 };
  void glow;
  void C;
  w.obj.look = [0.2, 1.6, 3, -0.6, 1, 0];
}
function curveOf(k: number[][]) {
  return (v: number) => {
    let i = 0;
    while (i < k.length - 2 && v > k[i + 1][0]) i++;
    const a = k[i],
      c = k[i + 1],
      t = smooth(0, 1, (v - a[0]) / (c[0] - a[0]));
    return a.slice(1).map((q, j) => lerp(q, c[j + 1], t));
  };
}

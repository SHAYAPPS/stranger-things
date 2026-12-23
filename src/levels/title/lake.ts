// Shoreline Road at dusk: from the lake, with five porches and one dark one; along the mailboxes; and June's bicycle under the lamp.
import * as THREE from 'three';
import type { Env, World } from '../../core/world';
import { glow, mat } from '../../gfx/materials';
import { Builder } from '../../gfx/builder';
import { halo, mist } from '../../gfx/fx';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import { paint, fit, F } from '../../kit/signs';
import { C, fbm, noise2, PI, rng, smooth, V } from '../../core/util';
import { still } from './water';

export const LAKE_Y = -1.25;
export const DUSK: Env = {
  sky: {
    top: '#141d42',
    mid: '#6d4a78',
    low: '#ff8a4e',
    sun: [-0.93, 0.0, -0.36],
    sunCol: '#ff8a48',
    sunSize: 0,
    cloud: 0.62,
    cloudCol: '#33294f',
    cloudLit: '#ff8d62',
    stars: 0.35,
    ground: '#0a0d18',
  },
  fog: { c: '#4a3c5c', sun: '#c86a4c', d: 0.0042, k: 0.05, y: LAKE_Y, max: 0.8 },
  sun: { c: '#ff8a58', i: 0.75, dir: [-0.93, 0.16, -0.3] },
  hemi: { s: '#5f68a4', g: '#2c2a38', i: 0.72 },
  env: 0.55,
  wind: 0.5,
  rim: '#5a4a70',
  amb: 'none',
  post: { exposure: 1.02, bloom: 0.62, sat: 1.08, contrast: 1.07, shadow: '#737492', high: '#96826e', vig: 0.5 },
};
/** from the east, as the moth goes: name, where, and what the house looks like (the same houses as in `town.ts`) */
export const ROW: [name: string, x: number, seed: number, col: string, trim: string, fl: 1 | 2, porch: 'full' | 'half', shut?: string][] = [
  ['Hale', 57, 12, '#c4a48c', '#efe8d6', 1, 'full', '#3c5048'],
  ['Ruiz', 38, 11, '#a8b4b8', '#efe8d6', 2, 'half'],
  ['Laine', 19, 10, '#cfc49a', '#e8e0cc', 2, 'full'],
  ['Brandt', 0, 9, '#9c8478', '#f0e6d0', 2, 'full', '#3c5048'],
  ['Koski', -19, 8, '#b8b8a4', '#efe8d6', 1, 'half'],
  ['Peltier', -38, 7, '#c89a78', '#f0e6d0', 2, 'full'],
];
const ground = (x: number, z: number) => {
  let h = 0;
  h += smooth(8, -30, z) * 3.4;
  h += (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 3 * smooth(0, -30, z);
  h -= smooth(46, 57, z) * 1.95;
  h -= Math.max(0, z - 57) * 0.22;
  h += (fbm(x * 0.4, z * 0.4, 3) - 0.5) * 0.3 * smooth(47, 52, z);
  return h;
};

/** a name the way its owner painted it: every box on the road is in another hand */
const HANDS: Record<string, (g: CanvasRenderingContext2D, w: number, h: number) => void> = {
  Hale: (g, w, h) => {
    g.fillStyle = '#e9e2cc';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#7c2f24';
    g.lineWidth = 7;
    g.strokeRect(16, 16, w - 32, h - 32);
    g.fillStyle = '#1e2a34';
    fit(g, 'Hale', w / 2, h * 0.53, w * 0.8, h * 0.74, F.cap);
  },
  Ruiz: (g, w, h) => {
    g.fillStyle = '#34655e';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f3dfae';
    g.save();
    g.translate(w / 2, h * 0.52);
    g.transform(1, 0, -0.16, 1, 0, 0);
    fit(g, 'Ruiz', 0, 0, w * 0.7, h * 0.86, F.mk);
    g.restore();
    /* one daisy, by a child */
    g.fillStyle = '#f7efe0';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283;
      g.beginPath();
      g.ellipse(w * 0.89 + Math.cos(a) * 15, h * 0.3 + Math.sin(a) * 15, 10, 6, a, 0, 7);
      g.fill();
    }
    g.fillStyle = '#e8a83a';
    g.beginPath();
    g.arc(w * 0.89, h * 0.3, 8, 0, 7);
    g.fill();
  },
  Laine: (g, w, h) => {
    g.fillStyle = '#8f9a9a';
    g.fillRect(0, 0, w, h);
    /* stuck-on letters from the hardware store, not quite in line */
    let x = w * 0.1;
    for (const [i, c] of ['L', 'A', 'I', 'N', 'E'].entries()) {
      const W = w * 0.15;
      g.save();
      g.translate(x + W / 2, h * 0.5 + [2, -5, 4, -2, 6][i]);
      g.rotate([0.02, -0.04, 0.05, -0.02, 0.07][i]);
      g.fillStyle = '#17191a';
      g.fillRect(-W / 2, -h * 0.34, W, h * 0.68);
      g.fillStyle = '#e6c25a';
      fit(g, c, 0, h * 0.04, W * 0.9, h * 0.6, F.ov, 800);
      g.restore();
      x += w * 0.163;
    }
  },
  Brandt: (g, w, h) => {
    g.fillStyle = '#6d6a63';
    g.fillRect(0, 0, w, h);
    const r = rng(8);
    for (let i = 0; i < 60; i++) {
      g.fillStyle = `rgba(${r() < 0.6 ? '94,58,38' : '120,120,112'},${r.r(0.08, 0.3)})`;
      g.beginPath();
      g.ellipse(r() * w, r() * h, r.r(4, 40), r.r(3, 14), r() * 3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 0.62;
    g.fillStyle = '#2a2a2a';
    fit(g, 'BRANDT', w / 2, h * 0.55, w * 0.78, h * 0.5, F.ov, 600);
    g.globalAlpha = 1;
    g.fillStyle = '#6d6a63';
    for (let i = 0; i < 130; i++) g.fillRect(r() * w, r() * h, r.r(3, 26), r.r(1, 5));
  },
  /* a week after the story: somebody has bought a pot of paint */
  BrandtLater: (g, w, h) => {
    g.fillStyle = '#ece4cd';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#7a2c22';
    fit(g, 'O. Brandt', w / 2, h * 0.52, w * 0.84, h * 0.66, F.cap);
  },
  Koski: (g, w, h) => {
    g.fillStyle = '#d9d6c8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#26527a';
    fit(g, 'Koski', w / 2, h * 0.54, w * 0.82, h * 0.72, F.cp, 700);
    g.fillRect(w * 0.1, h * 0.86, w * 0.8, 5);
  },
  Peltier: (g, w, h) => {
    g.fillStyle = '#1f3a34';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#e0b75a';
    fit(g, 'A. Peltier', w / 2, h * 0.47, w * 0.84, h * 0.62, F.cap);
    g.font = `600 ${h * 0.17}px ${F.ov}`;
    g.fillStyle = '#c9c2a8';
    g.textAlign = 'center';
    g.fillText('clocks · watches', w / 2, h * 0.84);
  },
};
/** a mailbox good enough to be looked at from an arm's length. The name is on the side that faces +x */
function letterbox(
  w: World,
  x: number,
  z: number,
  name: string,
  o: { lean?: number; flag?: boolean; col: string; post?: string; rust?: number; ivy?: boolean },
) {
  const b = w.b,
    y = w.phys.height(x, z),
    L = 0.5,
    R = 0.105,
    h = 1.06;
  b.push()
    .t(x, y, z)
    .rx(o.lean ?? 0)
    .rz((o.lean ?? 0) * 0.6);
  b.use(mat('wood', { rough: 0.9 }), o.post || '#8a7a66');
  b.box(0, -0.2, 0, 0.095, h + 0.2, 0.095, { r: 0.008 });
  b.box(0, h - 0.035, 0, 0.17, 0.035, L * 0.86, { r: 0.004 });
  b.bar(0, h - 0.34, 0.03, 0, h - 0.05, 0.2, 0.022, 6);
  const m = mat('metal', { rough: 0.55, metal: 0.55 });
  b.use(m, o.col);
  b.box(0, h, 0, 0.21, 0.125, L, { r: 0.006 });
  b.push()
    .t(0, h + 0.125, -L / 2)
    .rx(PI / 2);
  b.cyl(0, 0, 0, R, R, L, 26);
  b.pop();
  /* rolled edges, back and front, and the little door with its latch */
  b.use(m, C(o.col).multiplyScalar(0.72).getStyle());
  for (const s of [-1, 1]) {
    const P: number[][] = [];
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * PI;
      P.push([Math.cos(a) * (R + 0.004), h + 0.125 + Math.sin(a) * (R + 0.004), s * (L / 2 - 0.004)]);
    }
    b.tube([[R + 0.004, h, s * (L / 2 - 0.004)], ...P, [-R - 0.004, h, s * (L / 2 - 0.004)]], 0.006, 6);
  }
  b.box(0, h + 0.205, L / 2 + 0.004, 0.03, 0.045, 0.012, { r: 0.004 });
  b.use(mat(null, { rough: 0.5 }), '#b8402c');
  b.push().t(R + 0.012, h + 0.1, 0.09);
  if (!o.flag) b.rx(-PI / 2);
  b.box(0, 0, 0, 0.006, 0.17, 0.022);
  b.box(0, 0.13, 0.012, 0.006, 0.05, 0.05);
  b.pop();
  const t = paint('title-mb' + name, 512, 160, HANDS[name]);
  b.use(mat(null, { map: t, rough: 0.62, key: 'title-mb' + name, decal: true }));
  b.push()
    .t(0.1065, h + 0.071, -0.035)
    .ry(PI / 2);
  b.pic(0, 0, 0, 0.36, 0.1125);
  b.pop();
  b.pop();
  return V(x, y + h + 0.125 + R, z);
}
export const BOX = { x0: 15.2, dx: -4.1, z: 35.9 };

/** thirty-six lanterns on the water: paper on a little raft of cedar, the way they are folded in the fourth grade */
function lanterns(w: World) {
  const n = 36,
    r = rng(1951),
    q = new Builder(),
    side = paint('title-lantern', 128, 160, (g, W, H) => {
      const k = g.createRadialGradient(W / 2, H * 0.68, 6, W / 2, H * 0.6, H * 0.72);
      k.addColorStop(0, '#fff4d0');
      k.addColorStop(0.35, '#ffc873');
      k.addColorStop(1, '#c8642a');
      g.fillStyle = k;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = 'rgba(90,40,14,.5)';
      g.lineWidth = 5;
      g.strokeRect(2, 2, W - 4, H - 4);
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(W / 2, 0);
      g.lineTo(W / 2, H);
      g.stroke();
      /* cut out with nail scissors: a moth */
      g.fillStyle = 'rgba(255,250,226,.95)';
      for (const s of [1, -1]) {
        g.beginPath();
        g.ellipse(W / 2 + s * 17, 66, 17, 10, s * -0.5, 0, 7);
        g.ellipse(W / 2 + s * 12, 82, 11, 8, s * 0.6, 0, 7);
        g.fill();
      }
    });
  q.use(glow('#ffffff', 1.5, { map: side }));
  for (let i = 0; i < 4; i++) {
    q.push()
      .ry((i * PI) / 2)
      .t(0, 0.135, 0.082);
    q.pic(0, 0, 0, 0.164, 0.21);
    q.pop();
  }
  q.use(mat('wood'), '#7a5a3a');
  q.box(0, -0.01, 0, 0.26, 0.032, 0.26, { r: 0.006 });
  const g = new THREE.Group(),
    M: THREE.InstancedMesh[] = [];
  q.build(g);
  for (const m of [...g.children] as THREE.Mesh[]) {
    const I = new THREE.InstancedMesh(m.geometry, m.material as THREE.Material, n);
    I.frustumCulled = false;
    w.scene.add(I);
    M.push(I);
  }
  /* where they are: let go at the pier, one after the other, and the wind is from the land */
  const at: { x: number; z: number; a: number; s: number }[] = [];
  for (let i = 0, k = 0; i < n && k < 4000; k++) {
    const d = 4.5 + 30 * Math.pow(r(), 0.8),
      v = r.r(-0.46, 0.4) * d,
      x = 59 - d * 0.55 + v * 0.83,
      z = 100 - d * 0.83 - v * 0.55;
    if (at.every((p) => Math.hypot(p.x - x, p.z - z) > 1.15 + d * 0.03)) {
      at.push({ x, z, a: r() * 6, s: r.r(0, 9) });
      i++;
    }
  }
  /* the nearest one is lit first */
  at.sort((p, q) => q.z - p.z + (q.x - p.x) * 0.5);
  const pos = new Float32Array(n * 3),
    on = new Float32Array(n),
    geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aOn', new THREE.BufferAttribute(on, 1));
  const gl = new THREE.Points(
    geo,
    new THREE.ShaderMaterial({
      uniforms: { uH: { value: 600 } },
      vertexShader:
        'attribute float aOn;varying float vO;uniform float uH;void main(){vO=aOn;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(400.,uH*projectionMatrix[1][1]*1.05/max(.4,-p.z));}',
      fragmentShader:
        'varying float vO;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),2.6)*.62*vO;gl_FragColor=vec4(vec3(1.,.6,.25)*a,a);}',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  gl.frustumCulled = false;
  gl.onBeforeRender = (R) => ((gl.material as THREE.ShaderMaterial).uniforms.uH.value = R.getRenderTarget()?.height || R.domElement.height) as any;
  w.scene.add(gl);
  const m4 = new THREE.Matrix4(),
    e = new THREE.Euler(),
    qn = new THREE.Quaternion(),
    one = new THREE.Vector3(1, 1, 1),
    c = new THREE.Color();
  const all = [...M, gl];
  w.obj.boats = {
    n,
    /** shows them `t` seconds after the first was let go; `k(i)`: how bright number i is, 0 to 1 */
    at(t: number, k: (i: number) => number) {
      for (const o of all) o.visible = true;
      at.forEach((p, i) => {
        const x = p.x + 0.055 * t + 0.1 * Math.sin(t * 0.21 + p.s),
          z = p.z + 0.075 * t + 0.1 * Math.cos(t * 0.17 + p.s * 2),
          y = LAKE_Y + 0.012 + 0.008 * Math.sin(t * 1.1 + p.s),
          b = k(i);
        m4.compose(V(x, y, z), qn.setFromEuler(e.set(0.03 * Math.sin(t * 0.9 + p.s), p.a + 0.05 * t, 0.03 * Math.cos(t * 0.8 + p.s))), one);
        for (const I of M) {
          I.setMatrixAt(i, m4);
          I.instanceMatrix.needsUpdate = true;
        }
        M[0].setColorAt(i, c.setScalar(0.1 + 0.9 * b));
        pos[i * 3] = x;
        pos[i * 3 + 1] = y + 0.13;
        pos[i * 3 + 2] = z;
        on[i] = b;
      });
      M[0].instanceColor!.needsUpdate = true;
      geo.attributes.position.needsUpdate = geo.attributes.aOn.needsUpdate = true;
    },
    hide() {
      for (const o of all) o.visible = false;
    },
  };
  w.obj.boats.at(0, () => 0);
  w.obj.boats.hide();
}

/** `later`: a week after the story, for the credits. The dark house has a lamp, and there are lanterns on the lake */
export function lakeside(w: World, later = false) {
  const b = w.b,
    r = rng(1986);
  w.phys.height = ground;
  const lawn = mat('grass'),
    lea = mat('leaves'),
    peb = mat('pebbles'),
    con = mat('concrete'),
    col = C('#fff');
  X.terrain(
    w,
    [-120, -36, 108, 66],
    3,
    (x, z) => (z > 50.5 ? peb : fbm(x * 0.09, z * 0.09 + 3, 3) > 0.54 ? lea : lawn),
    (x, z) => col.setRGB(1, 1, 1).multiplyScalar(0.8 + 0.3 * noise2(x * 0.24, z * 0.24)),
    -0.02,
  );
  const road = [
    [-130, 40],
    [110, 40],
  ];
  X.strip(w, road, 7, { m: mat('asphalt', { bump: 0.45 }), y: 0.02 });
  X.dashes(w, road, {});
  b.use(con, '#d8d2c4');
  for (let x = -112; x < 100; x += 14) b.box(x + 7, -0.2, 34.7, 13.96, 0.3, 1.7);
  const lamps: any[] = (w.obj.lamps = []);
  ROW.forEach(([name, x, seed, c, trim, fl, porch, shut], i) => {
    const h = X.house(w, x, 26, 0, {
      seed,
      col: c,
      trim,
      fl,
      porch,
      w: fl === 1 ? 10 : 9,
      lit: 0,
      porchOn: false,
      porchTag: name,
      shut,
      num: String(114 + (9 - i - 2) * 6),
      pumpkin: name !== 'Brandt',
    });
    h.light.on = false;
    /* seen from the lake a lamp is mostly its own glow */
    const far = halo('#ff9d4a', 7, 0.62);
    far.position.copy(h.bulb).setZ(h.bulb.z + 1.4);
    far.visible = false;
    w.scene.add(far);
    lamps.push({ name, l: h.light, bulb: h.bulb, far, h });
    X.strip(
      w,
      [
        [h.step.x, h.step.z - 0.6],
        [h.step.x, 34],
      ],
      1.3,
      { m: con, y: 0.05, crown: 0, col: '#d8d2c4' },
    );
  });
  /* the boxes stand closer together than the houses do: a moth does not see the lots, it sees the next thing */
  const O: Record<string, any> = {
    Hale: { col: '#c9cdc4', flag: true },
    Ruiz: { col: '#34655e', lean: 0.03 },
    Laine: { col: '#8f9a9a', lean: -0.04, flag: true },
    Brandt: later ? { col: '#ece4cd', lean: 0.01, flag: true } : { col: '#6d6a63', lean: 0.075, post: '#6a6056' },
    Koski: { col: '#d9d6c8', lean: 0.01 },
    Peltier: { col: '#1f3a34', lean: -0.02 },
  };
  w.obj.tops = ROW.map(([name], i) =>
    letterbox(w, BOX.x0 + BOX.dx * i, BOX.z + 0.12 * Math.sin(i * 2.1), later && name === 'Brandt' ? 'BrandtLater' : name, O[name]),
  );
  /* a low rail along the water, posts and wires, trees between the houses */
  X.guardrail(w, [
    [-110, 46.4],
    [100, 46.4],
  ]);
  let last: THREE.Vector3[] | null = null;
  for (let x = 88; x > -118; x -= 31) {
    const p = X.pole(w, x, 33.2, PI / 2, 8.6);
    if (last) X.wires(w, last, p, 0.8);
    last = p;
  }
  const fl = new Flora(w);
  for (const [i, x] of [67, 47.5, 28.5, 9.6, -9.5, -28.6, -47].entries()) {
    if (i % 3 === 1) fl.birch(x, 20 + r.r(-3, 6), { h: r.r(8, 10), seed: i + 2 });
    else fl.maple(x, 21 + r.r(-3, 7), { h: r.r(7.5, 10), seed: i + 4, bare: i === 4 });
    fl.pine(x + r.r(-4, 4), 6 + r.r(-5, 3), { h: r.r(11, 17), seed: i + 9 });
    fl.pine(x + r.r(5, 9), -4 + r.r(-7, 3), { h: r.r(13, 19), seed: i + 29 });
  }
  for (let i = 0; i < 16; i++) fl.pine(-58 - r() * 52, 8 + r.r(-22, 20), { h: r.r(9, 18), seed: i + 60 });
  for (let i = 0; i < 9; i++) fl.pine(74 + r() * 34, 14 + r.r(-22, 14), { h: r.r(10, 17), seed: i + 90 });
  for (let i = 0; i < 26; i++) fl.bush(-60 + r() * 130, 47.6 + r.r(0, 3.4), { r: r.r(0.3, 0.8), seed: i });
  fl.grass([-20, 33.4, 26, 37.2], 900, (_x, z) => z > 36.35 || Math.abs(z - 34.7) < 0.9);
  fl.litter([-24, 33, 30, 44], 420);
  fl.done();
  X.hills(w, 210, 26, '#1b1f33', PI * 0.62, PI * 1.5, -2, 3);
  const wt = still(LAKE_Y, [520, 330], { deep: '#02070b', at: [0, 57 + 165 - 4], calm: 1 });
  w.scene.add(wt.mesh);
  w.obj.water = wt;
  w.obj.mirror = wt.mirror;
  if (later) lanterns(w);
  const mi = mist(26, [-90, 62, 70, 96], LAKE_Y + 0.05, 15, '#6a5672', 0.16, 4);
  w.scene.add(mi);
  wt.mirror.not.push(mi);
  w.obj.look = [60, 1, 100, 0, 1, 30];
}

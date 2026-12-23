// The porch of the Makis, sixty watts, clear, same as always: the last place in the credits, before the town is seen from the lake (night.ts).
import * as THREE from 'three';
import type { Env, World } from '../../core/world';
import { mat, glow } from '../../gfx/materials';
import { halo, Moths } from '../../gfx/fx';
import { lake } from '../../gfx/sky';
import { Flora } from '../../kit/flora';
import * as X from '../../kit/ext';
import { paint, fit, F } from '../../kit/signs';
import { C, noise2, PI, V } from '../../core/util';

export const HOME: Env = {
  sky: {
    top: '#060c20',
    mid: '#131f42',
    low: '#3a3454',
    sun: [-0.96, 0.0, 0.28],
    sunCol: '#7a3a34',
    sunSize: 0,
    stars: 0.9,
    cloud: 0.36,
    cloudCol: '#0c1328',
    cloudLit: '#3a2a40',
    ground: '#05080f',
  },
  fog: { c: '#151d34', sun: '#3a2c40', d: 0.009, k: 0.04, y: -1, max: 0.85 },
  hemi: { s: '#3a4c86', g: '#1a1614', i: 0.42 },
  env: 0.42,
  wind: 0.4,
  rim: '#26345a',
  amb: 'none',
  post: { exposure: 1.02, bloom: 0.66, sat: 1.06, contrast: 1.06, shadow: '#727c98', high: '#9a8868', vig: 0.5 },
};
export const BULB = V(0, 1.98, 0.3);
/** how strong the lamp is, all round and downward */
const AMP = 4.6,
  BEAM = 8;
/** the other side of the lake */
const FAR = V(-186, 1.1, 89);
export function porch(w: World) {
  const b = w.b;
  w.env = HOME;
  w.phys.height = (_x, z) => -0.55 - 0.012 * Math.max(0, z - 6) * Math.max(0, z - 6) * (z < 20 ? 1 : 0) - (z >= 20 ? 2.4 : 0);
  const wht = mat(null, { rough: 0.62, key: 'wpaint' });
  /* the wall runs along x and looks at +z. The deck is at y 0 */
  b.use(mat('siding'), '#a9b8a8');
  b.box(0, -0.5, -0.15, 16, 3.2, 0.3);
  b.use(mat('plank'), '#8f8676');
  b.box(0, -0.12, 1.15, 16, 0.1, 2.3);
  b.use(wht, '#efe8d6');
  b.box(0, -0.4, 2.27, 16, 0.28, 0.05);
  b.box(0, -0.02, 0.012, 16, 0.14, 0.03);
  X.door_(b, -0.76, 0, 0.03, '#2f5a5a', { trim: '#efe8d6', glass: false });
  X.window_(b, null, -3.2, 0.85, 0.03, 1.1, 1.35, { trim: '#efe8d6', lit: '#a8573a', i: 0.42 });
  X.window_(b, null, 2.35, 0.85, 0.03, 1.1, 1.35, { trim: '#efe8d6' });
  b.push().t(-1.68, 1.74, 0.02);
  b.use(
    mat(null, {
      map: paint('n114', 128, 64, (g, a, h) => {
        g.fillStyle = '#23302e';
        g.fillRect(0, 0, a, h);
        g.fillStyle = '#e8d8a8';
        fit(g, '114', a / 2, h / 2 + 3, a * 0.86, 48, F.ov, 800);
      }),
      rough: 0.5,
      key: 'n114',
    }),
  );
  b.pic(0, 0, 0, 0.32, 0.16);
  b.pop();
  /* one post is missing on this side of the steps: it would stand in the middle of the name */
  const posts = [-8.6, -6, -3.4, 3.6, 5.8];
  for (const x of posts) {
    b.use(wht, '#efe8d6');
    b.box(x, -0.02, 2.16, 0.13, 2.5, 0.13);
    b.box(x, 2.34, 2.16, 0.22, 0.1, 0.22);
  }
  for (let i = 0; i < posts.length - 1; i++) {
    if (i === 2) continue;
    const a = posts[i],
      c = posts[i + 1];
    b.box((a + c) / 2, 0.76, 2.16, c - a, 0.06, 0.08);
    b.box((a + c) / 2, 0.1, 2.16, c - a, 0.05, 0.05);
    const k = Math.round((c - a) / 0.16);
    for (let j = 1; j < k; j++) b.box(a + ((c - a) * j) / k, 0.12, 2.16, 0.035, 0.66, 0.035);
  }
  b.box(0, 2.48, 1.15, 16.2, 0.16, 2.4);
  b.use(mat('board', { bump: 0.35 }), '#c8d4cc');
  b.box(0, 2.46, 1.1, 16, 0.02, 2.2);
  /* a seat on two chains, four pairs of boots, one pair small */
  b.push().t(-4.3, 0, 0.9);
  b.use(mat('plank'), '#c9bfa8');
  b.box(0, 0.42, 0, 1.3, 0.05, 0.46);
  b.box(0, 0.52, -0.22, 1.3, 0.46, 0.04);
  b.use(mat('metal'), '#666');
  for (const s of [1, -1]) b.bar(s * 0.6, 0.45, 0, s * 0.6, 2.46, 0, 0.008, 4);
  b.pop();
  b.use(mat('kraft', { rough: 1 }), '#8a6a44');
  b.box(-0.76, -0.02, 0.5, 0.86, 0.02, 0.5, { r: 0.005 });
  for (const [x, s, c] of [
    [0.52, 1, '#4a3626'],
    [0.86, 0.86, '#7a2a22'],
    [1.14, 0.7, '#2f4a3c'],
  ] as [number, number, string][])
    for (const k of [0, 1]) {
      b.push()
        .t(x + k * 0.115 * s, -0.02, 0.2 + 0.02 * k)
        .ry(0.08 * (k ? 1 : -1))
        .s(s);
      b.use(mat(null, { rough: 0.55 }), c);
      b.box(0, 0.025, 0.02, 0.09, 0.08, 0.25, { r: 0.03 });
      b.cyl(0, 0.08, -0.05, 0.047, 0.052, 0.2, 12, { cap: false });
      b.use(mat(null, { rough: 0.9 }), '#1c1714');
      b.box(0, 0, 0.02, 0.1, 0.025, 0.27, { r: 0.01 });
      b.pop();
    }
  /* the lamp */
  const [lx, ly, lz] = [BULB.x, BULB.y, BULB.z];
  b.use(mat(null, { rough: 0.4, metal: 0.5 }), '#2a2622');
  b.box(lx, ly + 0.06, 0.01, 0.1, 0.2, 0.04, { r: 0.008 });
  b.tube(
    [
      [lx, ly + 0.2, 0.02],
      [lx, ly + 0.27, 0.1],
      [lx, ly + 0.27, 0.22],
      [lx, ly + 0.2, lz],
    ],
    0.012,
    8,
  );
  b.cyl(lx, ly + 0.055, lz, 0.02, 0.022, 0.06, 14);
  const en = mat(null, { rough: 0.35, side: THREE.DoubleSide, key: 'enamel' });
  b.use(en, '#2f4a48');
  b.lathe(
    lx,
    ly + 0.06,
    lz,
    [
      [0.13, -0.01],
      [0.115, 0.03],
      [0.045, 0.1],
      [0.02, 0.14],
    ],
    28,
  );
  /* clear glass, a wire, and between switching on and burning there is a moment when you can see the wire */
  const glass = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        [0.0005, -0.052],
        [0.018, -0.0495],
        [0.034, -0.038],
        [0.0435, -0.018],
        [0.0455, 0.002],
        [0.041, 0.022],
        [0.029, 0.042],
        [0.0195, 0.06],
        [0.018, 0.07],
      ].map(([x, y]) => new THREE.Vector2(x, y)),
      32,
    ),
    new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color('#ffb860') } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader:
        'varying vec3 vN,vV;varying vec3 vP;void main(){vec4 w=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-w.xyz);vP=position;gl_Position=projectionMatrix*w;}',
      fragmentShader:
        'varying vec3 vN,vV;varying vec3 vP;uniform float uK;uniform vec3 uC;void main(){float f=1.-abs(dot(normalize(vN),normalize(vV)));float r=pow(f,3.);float s=smoothstep(.985,1.,dot(reflect(-normalize(vV),normalize(vN)),normalize(vec3(-.5,.55,.65))));vec3 c=uC*(r*(.05+1.3*uK)+.9*uK*(1.-f))+vec3(.5,.6,.8)*(r*.05+s*.25);gl_FragColor=vec4(c,1.);}',
    }),
  );
  glass.position.set(lx, ly, lz);
  glass.renderOrder = 5;
  w.scene.add(glass);
  const wire = new THREE.Group();
  {
    const P: THREE.Vector3[] = [];
    for (let i = 0; i <= 60; i++) {
      const u = i / 60;
      P.push(V(0.021 * Math.cos(u * PI), 0.006 + 0.008 * Math.sin(u * PI * 5) * Math.sin(u * PI), 0.021 * Math.sin(u * PI) - 0.008));
    }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 90, 0.00095, 5), glow('#ffffff', 1));
    wire.add(m);
    w.obj.wire = m;
    const pq = new THREE.MeshBasicMaterial({ color: '#2a2622' });
    for (const s of [1, -1]) {
      const c = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([V(s * 0.006, 0.055, 0), V(s * 0.009, 0.03, 0), V(s * 0.021, 0.006, -0.008)]),
          8,
          0.0006,
          4,
        ),
        pq,
      );
      wire.add(c);
    }
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.03, 10), pq);
    st.position.y = 0.045;
    wire.add(st);
  }
  wire.position.set(lx, ly, lz);
  w.scene.add(wire);
  w.obj.wireAt = wire;
  w.obj.glass = glass;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.0415, 20, 16), glow('#ffc878', 9, { transparent: true }));
  core.scale.y = 1.16;
  core.position.set(lx, ly - 0.002, lz);
  core.renderOrder = 4;
  w.scene.add(core);
  const h1 = halo('#ffb260', 1.5, 0.62),
    h2 = halo('#ff9a48', 5.2, 0.2);
  for (const h of [h1, h2]) {
    h.position.set(lx, ly, lz + 0.02);
    w.scene.add(h);
  }
  /* sixty watts are not much: they reach as far as the steps, and everything else is evening. The name needs that */
  const l = w.light(lx, ly - 0.08, lz + 0.22, '#ffb468', AMP, 5.4, { tag: 'home', pri: 3 }),
    l2 = w.light(lx - 0.1, ly + 0.1, lz + 0.5, '#ffb468', 0.8, 3.4, { tag: 'home', pri: 2 });
  w.key = { p: V(lx, ly - 0.01, lz + 0.03), t: V(lx - 0.35, 0, lz + 0.75), c: '#ffb468', i: BEAM, ang: 1.28, r: 6 };
  /** 0 dark, about .15 a wire that is only warm, 1 burning */
  w.obj.burn = (k: number) => {
    const f = Math.max(0, (k - 0.2) / 0.8),
      u = (glass.material as THREE.ShaderMaterial).uniforms;
    u.uK.value = f * f;
    (w.obj.wire.material as THREE.MeshBasicMaterial).color
      .set('#ff5a1a')
      .lerp(new THREE.Color('#fff0d0'), f)
      .multiplyScalar(k <= 0.001 ? 0.001 : 0.6 + 14 * k);
    const cm = core.material as THREE.MeshBasicMaterial;
    cm.color.set('#ffc878').multiplyScalar(9 * f);
    cm.opacity = Math.min(1, f * 1.2);
    core.visible = f > 0.01;
    h1.material.opacity = 0.62 * f + 0.05 * k;
    h2.material.opacity = 0.2 * f;
    l.i = AMP * f + 0.02 * k;
    l2.i = 0.8 * f;
    l.on = l2.on = k > 0.001;
    if (w.key) w.key.i = BEAM * f;
  };
  w.obj.burn(1);
  w.obj.soft = [h1, h2];
  /* the garden goes down to the road, and behind the road is the lake */
  X.terrain(
    w,
    [-70, 2.3, 24, 21],
    2,
    () => mat('grass'),
    (x, z) => C('#fff').multiplyScalar(0.75 + 0.3 * noise2(x * 0.3, z * 0.3)),
  );
  X.strip(
    w,
    [
      [-70, 13],
      [24, 13],
    ],
    7,
    { m: mat('asphalt', { bump: 0.45 }), y: 0.03 },
  );
  const lk = lake(420, 260, {
    deep: '#070d1a',
    sky: '#16203c',
    low: '#3a3450',
    glit: '#6a4a50',
    chop: 0.35,
    lamps: [[FAR.x, FAR.y, FAR.z, 1.5, 0.8, 0.34]],
  }) as any;
  lk.position.set(-60, -1.6, 20 + 130);
  w.scene.add(lk);
  X.hills(w, 260, 22, '#0b1226', -2.4, 0.9, -3, 5);
  /* and over there somebody else has left one on */
  const f1 = halo('#ffc06a', 1.5, 1),
    f2 = halo('#ff9a48', 6, 0.3);
  for (const h of [f1, f2]) {
    h.position.copy(FAR);
    w.scene.add(h);
  }
  const fl = new Flora(w);
  fl.maple(-13, 7.5, { h: 8, seed: 3 });
  fl.maple(-27, 6, { h: 9, seed: 6 });
  fl.birch(-20, 18, { h: 9, seed: 9 });
  fl.pine(-38, 5, { h: 14, seed: 12 });
  fl.pine(-46, 9, { h: 16, seed: 13 });
  fl.pine(-52, 3, { h: 15, seed: 14 });
  fl.bush(-6.2, 3.2, { r: 0.5, seed: 4 });
  fl.bush(-4.4, 3.1, { r: 0.42, seed: 5 });
  fl.bush(-9.4, 3.3, { r: 0.55, seed: 7 });
  fl.done();
  const mo = new Moths(16, { size: 0.03, glow: 0.45, c: '#ffe2b0' }).centres([BULB], 16);
  w.scene.add(mo.mesh);
  w.obj.moths = mo;
  w.obj.look = [5.6, 2, 1.4, 0, 1.9, 0.6];
}

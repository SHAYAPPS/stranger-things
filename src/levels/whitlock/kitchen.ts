// The Whitlocks' kitchen: stove, counter, the table with the lanterns on it, the sewing corner, the photographs by the back door.
import * as THREE from 'three';
import { Builder } from '../../gfx/builder';
import { glow, mat } from '../../gfx/materials';
import { halo, softTex } from '../../gfx/fx';
import * as N from '../../kit/int';
import { PI, rng, TAU, V } from '../../core/util';
import type { World } from '../../core/world';
import { U } from '../../gfx/materials';
import { cloth, print } from './prints';
const wood = () => mat('wood', { rough: 0.6 }),
  paint = () => mat(null, { rough: 0.55, key: 'ipaint' }),
  black = () => mat(null, { rough: 0.45, key: 'iblack' }),
  chrome = () => mat(null, { rough: 0.2, metal: 0.95 }),
  china = () => mat(null, { rough: 0.25, key: 'china' }),
  gloss = () => mat(null, { rough: 0.3, key: 'fridge' }),
  fabric = () => mat('fabric', { rough: 1 }),
  tint = () => mat(null, { map: cloth(), rough: 1, side: THREE.DoubleSide, key: 'whitlock cloth' });
type P4 = [number, number, number, number];
/** build in the local space of something that stands at p, facing +z */
export const at = (b: Builder, p: P4, f: () => void) => {
  b.push().t(p[0], p[1], p[2]).ry(p[3]);
  f();
  b.pop();
};
/** a coat on a hook. The hook is the origin, the wall is behind it at -z */
export function coat(b: Builder, c: string, o: { L?: number; k?: number; collar?: string; btn?: string; zip?: boolean; belt?: string } = {}) {
  const L = o.L ?? 0.92,
    k = o.k ?? 1,
    W = (q: number) => k * (q < 0.17 ? 0.045 + 0.135 * Math.sin((q / 0.17) * (PI / 2)) : 0.18 + 0.055 * ((q - 0.17) / 0.83)),
    D = (q: number) => (q < 0.17 ? 0.035 + 0.035 * (q / 0.17) : 0.07 + 0.035 * ((q - 0.17) / 0.83)),
    f = (a: number, q: number) => 1 + 0.075 * Math.sin(a * 5 + 1.1) * q;
  b.use(fabric(), c);
  b.surf(
    22,
    9,
    (u, q) => {
      const a = u * TAU;
      return [Math.sin(a) * W(q) * f(a, q), -q * L, 0.05 + Math.cos(a) * D(q) * f(a, q)];
    },
    { closed: true, flip: true, us: 2, vs: 3 },
  );
  for (const s of [1, -1])
    b.tube(
      [
        [s * 0.15 * k, -0.13, 0.055],
        [s * 0.215 * k, -0.27, 0.07],
        [s * 0.245 * k, -0.48, 0.085],
        [s * 0.232 * k, -0.7, 0.105],
      ],
      (t) => (0.055 - 0.012 * t) * k,
      10,
    );
  b.use(fabric(), o.collar || c);
  b.tube(
    [
      [-0.05 * k, -0.1, 0.115],
      [-0.075 * k, -0.02, 0.075],
      [0, 0.012, 0.03],
      [0.075 * k, -0.02, 0.075],
      [0.05 * k, -0.1, 0.115],
    ],
    0.022,
    8,
  );
  /* where it closes */
  const seam = Array.from({ length: 9 }, (_, i) => {
    const q = 0.12 + (i / 8) * 0.87;
    return [0.006, -q * L, 0.05 + D(q) * f(0, q) + 0.001];
  });
  b.use(o.zip ? chrome() : black(), o.zip ? '#b8b4a8' : '#1a1612');
  b.tube(seam, 0.0028, 5);
  if (!o.zip) {
    b.use(paint(), o.btn || '#2a2018');
    for (let i = 1; i < 6; i++) b.sphere(0.03, seam[i][1], seam[i][2] - 0.001, 0.01, 0.01, 0.005, 8, 5);
  }
  if (o.belt) {
    b.use(fabric(), o.belt);
    b.surf(
      22,
      2,
      (u, v) => {
        const a = u * TAU,
          q = 0.46 + v * 0.045;
        return [Math.sin(a) * W(q) * f(a, q) * 1.02, -q * L, 0.05 + Math.cos(a) * D(q) * f(a, q) * 1.05];
      },
      { closed: true, flip: true },
    );
    /* tied, not buckled, and one end longer */
    b.box(0.02, -0.5 * L, 0.05 + D(0.48) * 1.1, 0.03, 0.05, 0.02, { r: 0.008 });
    b.push()
      .t(0.035, -0.5 * L - 0.13, 0.05 + D(0.6) * 1.1)
      .rz(0.12);
    b.box(0, 0, 0, 0.028, 0.15, 0.005);
    b.pop();
  }
}
/** a school backpack that has been hung up by one strap. The hook is at y .42 above it */
export function pack(b: Builder, c: string) {
  b.use(fabric(), c);
  b.push().rz(0.09);
  b.box(0, -0.2, 0.1, 0.3, 0.36, 0.13, { r: 0.05 });
  b.box(0, -0.17, 0.185, 0.22, 0.17, 0.05, { r: 0.024 });
  b.use(fabric(), '#2c4229');
  b.box(0, 0.075, 0.105, 0.31, 0.1, 0.145, { r: 0.045 });
  for (const s of [1, -1])
    b.tube(
      [
        [s * 0.085, 0.13, 0.04],
        [s * 0.06, s > 0 ? 0.28 : 0.2, 0.0],
        [s * 0.02, s > 0 ? 0.43 : 0.1, -0.012],
        [s * 0.1, -0.1, 0.02],
      ],
      0.011,
      6,
    );
  b.use(chrome(), '#b8b4a8');
  b.box(0, -0.055, 0.215, 0.12, 0.006, 0.006);
  b.pop();
}
/** a bit of steam over a pot: a few soft sprites that rise and thin out. One draw call */
export function steam(w: World, p: THREE.Vector3, n = 9, size = 0.2, h = 0.75, op = 0.2) {
  const g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = i / n;
  g.setAttribute('aI', new THREE.InstancedBufferAttribute(a, 1));
  g.instanceCount = n;
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.uTime,
      tM: { value: softTex() },
      uP: { value: p.clone() },
      uS: { value: new THREE.Vector3(size, h, op) },
      uC: { value: new THREE.Color('#ffe8cc') },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float aI;uniform float uTime;uniform vec3 uP,uS;varying vec2 vU;varying float vA;
      void main(){float t=fract(uTime*.16+aI);vec3 p=uP;p.y+=uS.y*t;float s=aI*40.;p.x+=.07*t*sin(uTime*.7+s)+.05*t*sin(uTime*1.9+s*2.);p.z+=.07*t*cos(uTime*.6+s);
      float r=uTime*.3*(aI-.5)+s;vec2 q=position.xy*uS.x*(.45+1.5*t);q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r));vec4 v=viewMatrix*vec4(p,1.);v.xy+=q*vec2(1.,1.35);
      vU=uv;vA=smoothstep(0.,.14,t)*pow(1.-t,1.5)*smoothstep(.25,.8,-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader:
      'varying vec2 vU;varying float vA;uniform sampler2D tM;uniform vec3 uS,uC;void main(){float a=texture2D(tM,vU).a*vA*uS.z;if(a<.003)discard;gl_FragColor=vec4(uC*.8,a);}',
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 7;
  w.scene.add(me);
  return me;
}
/** the stove stands exactly where the Makis' does. It is white, and it is hers now */
export function stove(w: World, p: P4) {
  const b = w.b;
  at(b, p, () => {
    b.use(gloss(), '#f0ebdd');
    b.box(0, 0.05, 0, 0.74, 0.86, 0.6, { r: 0.02 });
    b.box(0, 0.9, -0.27, 0.74, 0.24, 0.06, { r: 0.015 });
    b.use(black(), '#171614');
    b.box(0, 0, 0, 0.7, 0.06, 0.54);
    b.box(0, 0.3, 0.302, 0.5, 0.3, 0.012, { r: 0.006 });
    for (const [x, z, r] of [
      [-0.19, 0.13, 0.1],
      [0.19, 0.13, 0.085],
      [-0.19, -0.11, 0.085],
      [0.19, -0.11, 0.1],
    ]) {
      b.use(chrome(), '#8a867c');
      b.cyl(x, 0.905, z, r + 0.012, r + 0.012, 0.007, 18);
      b.use(black(), '#171614');
      b.cyl(x, 0.912, z, 0.045, 0.04, 0.012, 14);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * PI;
        b.push()
          .t(x, 0.922, z)
          .ry(a + 0.4);
        b.box(0, 0, 0, r * 2, 0.011, 0.011);
        b.pop();
      }
    }
    b.use(chrome(), '#d0ccc0');
    b.box(0, 0.7, 0.335, 0.58, 0.022, 0.03, { r: 0.008 });
    for (const s of [1, -1]) b.box(s * 0.26, 0.7, 0.318, 0.02, 0.022, 0.03);
    b.box(0, 0.13, 0.302, 0.2, 0.018, 0.02, { r: 0.006 });
    for (let i = 0; i < 5; i++) {
      b.push()
        .t(-0.28 + i * 0.1 + (i > 1 ? 0.16 : 0), 1.02, -0.238)
        .rx(PI / 2);
      b.use(black(), '#26282a');
      b.cyl(0, 0, 0, 0.024, 0.02, 0.022, 12);
      b.pop();
    }
    b.use(china(), '#f6f0e0');
    b.push()
      .t(-0.02, 1.02, -0.238)
      .rx(PI / 2);
    b.cyl(0, 0, 0, 0.045, 0.045, 0.008, 20);
    b.pop();
    b.use(black(), '#1c1a18');
    b.box(-0.02, 1.02, -0.228, 0.004, 0.03, 0.003);
    b.box(-0.01, 1.018, -0.228, 0.024, 0.004, 0.003);
    b.solid(0, 0, 0, 0.74, 1, 0.6, { nocam: true });
    /* the chili has been on since two. Nobody may improve it */
    b.use(gloss(), '#c64a26');
    b.lathe(
      -0.19,
      0.934,
      0.13,
      [
        [0.105, 0],
        [0.125, 0.012],
        [0.13, 0.1],
        [0.13, 0.145],
        [0.136, 0.15],
        [0.122, 0.152],
        [0.12, 0.12],
      ],
      24,
    );
    for (const s of [1, -1]) b.box(-0.19 + s * 0.148, 1.05, 0.13, 0.04, 0.014, 0.07, { r: 0.006 });
    b.use(china(), '#7a2a16');
    b.cyl(-0.19, 1.045, 0.13, 0.121, 0.121, 0.004, 24);
    const r = rng(4);
    for (let i = 0; i < 16; i++) {
      const a = r() * TAU,
        q = Math.sqrt(r()) * 0.1;
      b.col(r.pick(['#a83a20', '#5a1c10', '#c86a2a', '#8a3a1a']));
      b.sphere(-0.19 + Math.sin(a) * q, 1.049, 0.13 + Math.cos(a) * q, 0.012, 0.006, 0.009, 6, 4);
    }
    b.use(wood(), '#c89a64');
    b.bar(-0.13, 1.03, 0.16, 0.0, 1.17, 0.28, 0.008, 6);
    /* her comb, on a folded cloth at the back, where a small boy could not reach it any more. He is not small any more */
    b.use(fabric(), '#4a8a84');
    b.box(0.2, 0.934, -0.12, 0.17, 0.014, 0.13, { r: 0.006 });
    b.use(chrome(), '#d8a850');
    b.push().t(0.2, 0.953, -0.12).ry(0.5);
    b.box(0.05, 0, 0, 0.12, 0.007, 0.012);
    for (let i = 0; i < 17; i++) b.box(-0.004 + i * 0.0068, 0.0005, 0.017, 0.0026, 0.005, 0.026);
    b.use(wood(), '#5a3420');
    b.bar(-0.01, 0.004, 0, -0.12, 0.004, 0, 0.011, 8);
    b.pop();
    /* kettle */
    b.use(gloss(), '#2f6a66');
    b.lathe(
      0.19,
      0.934,
      0.13,
      [
        [0.085, 0],
        [0.098, 0.02],
        [0.09, 0.09],
        [0.05, 0.13],
        [0.02, 0.137],
        [0.001, 0.139],
      ],
      20,
    );
    b.tube(
      [
        [0.27, 0.98, 0.13],
        [0.32, 1.02, 0.13],
        [0.335, 1.06, 0.13],
      ],
      (t) => 0.019 - t * 0.009,
      8,
    );
    b.use(black(), '#1c1a18');
    b.sphere(0.19, 1.082, 0.13, 0.013, 0.013, 0.013, 8, 6);
    b.tube(
      [
        [0.12, 1.03, 0.13],
        [0.13, 1.12, 0.13],
        [0.19, 1.15, 0.13],
        [0.25, 1.12, 0.13],
        [0.26, 1.03, 0.13],
      ],
      0.008,
      6,
    );
  });
}
/** everything on and around the counter. The sink is at x -3.1 */
export function counter(w: World) {
  const b = w.b,
    S = print(),
    H = 0.9;
  N.cabinet(w, [-3.5, 0, -3.86, 0], 2.9, { sink: 0.4, upper: false, col: '#3a6e6c', top: '#cbbd9c' });
  /* cupboard on the left, open shelves on the right */
  b.push().t(-4.55, 0, -3.96);
  b.use(paint(), '#3a6e6c');
  b.box(0, 1.45, 0, 0.72, 0.76, 0.32, { r: 0.008 });
  for (const s of [1, -1]) {
    b.col('#467c78');
    b.box(s * 0.178, 1.48, 0.165, 0.34, 0.7, 0.02, { r: 0.006 });
    b.use(chrome(), '#c8a45a');
    b.box(s * 0.035, 1.52, 0.182, 0.012, 0.08, 0.014);
    b.use(paint(), '#3a6e6c');
  }
  b.pop();
  b.use(wood(), '#b8804c');
  for (const y of [1.42, 1.74]) {
    b.box(-2.13, y, -4.02, 0.44, 0.026, 0.19, { r: 0.004 });
    for (const s of [1, -1]) b.box(-2.13 + s * 0.17, y - 0.09, -4.08, 0.02, 0.09, 0.09);
  }
  const r = rng(31);
  for (let i = 0; i < 6; i++) {
    /* spices, in jars that used to be something else */
    const x = -2.3 + i * 0.067;
    b.use(china(), r.pick(['#8a3a1c', '#c88a2a', '#5a6a34', '#a86a34', '#6a2a1a']));
    b.cyl(x, 1.446, -4.03, 0.025, 0.025, 0.066, 12);
    b.use(paint(), r.pick(['#d8d0bc', '#b8402c', '#e8dcc0']));
    b.cyl(x, 1.512, -4.03, 0.027, 0.027, 0.018, 12);
  }
  for (const [x, c] of [
    [-2.27, '#c8552c'],
    [-2.15, '#e9b44c'],
    [-2.03, '#3f8480'],
  ] as [number, string][]) {
    b.use(china(), c);
    b.lathe(
      x,
      1.766,
      -4.02,
      [
        [0.03, 0],
        [0.036, 0.01],
        [0.04, 0.08],
        [0.037, 0.08],
        [0.033, 0.01],
        [0.001, 0.008],
      ],
      16,
    );
    b.tube(
      [
        [x + 0.036, 1.83, -4.0],
        [x + 0.06, 1.82, -3.99],
        [x + 0.058, 1.79, -3.99],
        [x + 0.035, 1.782, -4.0],
      ],
      0.005,
      5,
      false,
    );
  }
  /* flour, sugar, and one tin that says TEA and holds string */
  [
    ['#e8dcc0', 0.085, 0.2],
    ['#e8dcc0', 0.075, 0.17],
    ['#e8dcc0', 0.065, 0.14],
  ].forEach(([c, q, h], i) => {
    const x = -4.72 + i * 0.17;
    b.use(gloss(), c as string);
    b.cyl(x, H, -3.96, q as number, q as number, h as number, 20);
    b.use(gloss(), '#c8552c');
    b.cyl(x, H + (h as number), -3.96, (q as number) + 0.004, (q as number) + 0.002, 0.024, 20);
    b.use(black(), '#1c1a18');
    b.sphere(x, H + (h as number) + 0.034, -3.96, 0.012, 0.012, 0.012, 8, 6);
  });
  /* three clean dishes that belong to three other kitchens */
  for (let i = 0; i < 3; i++) {
    const y = H + i * 0.062,
      c = ['#8a4a2a', '#e8e0cc', '#c8a03a'][i];
    b.use(china(), c);
    b.push().t(-4.58, y, -3.68).ry([0.05, -0.12, 0.2][i]);
    b.box(0, 0, 0, 0.3 - i * 0.02, 0.058, 0.19 - i * 0.012, { r: 0.018 });
    S.pic(b, 'dish' + i, 0.0, 0.032, 0.0965 - i * 0.006, 0.15, 0.03);
    b.pop();
  }
  /* the board, the good knife, two peppers and an onion that did not make it */
  b.use(wood(), '#c89a62');
  b.box(-3.95, H, -3.77, 0.44, 0.026, 0.28, { r: 0.008 });
  b.use(chrome(), '#d8dcdc');
  b.push()
    .t(-3.93, H + 0.0275, -3.69)
    .ry(0.16);
  b.prism(
    [
      [-0.02, 0],
      [0.16, 0],
      [0.17, 0.004],
      [0.17, 0.0048],
      [-0.02, 0.0048],
    ],
    -0.02,
    0.022,
  );
  b.use(black(), '#201a16');
  b.box(-0.085, 0, 0.001, 0.13, 0.018, 0.026, { r: 0.006 });
  b.pop();
  for (const [x, z, c, q] of [
    [-4.05, -3.84, '#3f7a3a', 0.036],
    [-4.1, -3.76, '#c8382a', 0.034],
    [-3.86, -3.85, '#d8b888', 0.033],
  ] as [number, number, string, number][]) {
    b.use(china(), c);
    b.sphere(x, H + 0.026 + q * 0.9, z, q, q * 0.92, q, 12, 8);
    b.use(paint(), '#5a6a34');
    b.bar(x, H + 0.026 + q * 1.7, z, x + 0.006, H + 0.026 + q * 2.15, z, 0.004, 5);
  }
  S.pic(b, 'knife', -3.95, H + 0.013, -3.6295, 0.2, 0.024);
  /* the drawer his things have been moving into since May */
  S.pic(b, 'drawer', -4.23, 0.775, -3.539, 0.17, 0.034);
  /* by the sink: soap, a brush, a cloth from the same eleven yards */
  b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' }), '#7ac08a');
  b.cyl(-3.53, H, -4.03, 0.028, 0.026, 0.15, 12);
  b.use(paint(), '#e8e0cc');
  b.cyl(-3.53, H + 0.15, -4.03, 0.014, 0.012, 0.03, 10);
  b.use(tint(), '#ffffff');
  b.surf(
    6,
    8,
    (u, v) => {
      const e = v * 0.36;
      return [-2.72 + (u - 0.5) * 0.2, H + 0.012 + (e < 0.05 ? 0 : -(e - 0.05)), -3.545 + Math.min(0.05, e) * 0.5 + 0.006 * Math.sin(u * 9)];
    },
    { us: 0.4, vs: 0.8, flip: true },
  );
  /* the recipe tin, with its lid up */
  b.use(gloss(), '#b8402c');
  b.push().t(-2.53, H, -3.74).ry(-0.18);
  b.box(0, 0, 0, 0.17, 0.09, 0.11, { r: 0.006 });
  b.push().t(0, 0.09, -0.055).rx(-1.15);
  b.box(0, 0, 0.055, 0.172, 0.014, 0.112, { r: 0.004 });
  b.pop();
  for (let i = 0; i < 7; i++) {
    b.push()
      .t(0, 0.02, -0.038 + i * 0.0125)
      .rx(-0.12);
    if (i === 3) S.pic(b, 'recipe', 0, 0.075, 0.001, 0.15, 0.093);
    else {
      b.use(paint(), i % 2 ? '#f0e6cc' : '#e6d8b8');
      b.box(0, 0, 0, 0.15, 0.075 + (i % 3) * 0.004, 0.001);
    }
    b.pop();
  }
  b.pop();
  w.obj.tin = V(-2.53, 1.0, -3.74);
}
/** the little radio on the counter. Before dark it gets the polka hour; after dark, on a clear night, it gets Detroit */
export function radio(w: World, p: P4) {
  const b = w.b;
  at(b, p, () => {
    b.use(gloss(), '#5aa09a');
    b.box(0, 0.008, 0, 0.27, 0.165, 0.09, { r: 0.022 });
    b.use(gloss(), '#efe6cf');
    b.box(-0.045, 0.028, 0.041, 0.15, 0.125, 0.012, { r: 0.008 });
    b.use(black(), '#4a4438');
    for (let i = 0; i < 9; i++) b.box(-0.045, 0.04 + i * 0.0115, 0.0475, 0.126, 0.004, 0.003);
    b.use(chrome(), '#c8a45a');
    for (const y of [0.125, 0.06]) {
      b.push()
        .t(0.085, y, 0.042)
        .rx(PI / 2);
      b.cyl(0, 0, 0, y > 0.1 ? 0.03 : 0.018, y > 0.1 ? 0.027 : 0.016, 0.018, 18);
      b.pop();
    }
    b.bar(0.1, 0.17, -0.02, 0.27, 0.62, -0.09, 0.0025, 4);
    /* foil on the end of the aerial. It helps, or they think it helps */
    b.use(mat(null, { rough: 0.2, metal: 0.95 }), '#e0e2e4');
    b.sphere(0.27, 0.62, -0.09, 0.02, 0.028, 0.018, 7, 5);
    b.use(black(), '#201c18');
    b.tube(
      [
        [-0.12, 0.03, -0.045],
        [-0.16, 0.006, -0.08],
        [-0.13, 0.006, -0.2],
      ],
      0.003,
      4,
      false,
    );
  });
  const q = new Builder(),
    m = glow('#ffc070', 1.5);
  q.push().t(p[0], p[1], p[2]).ry(p[3]);
  q.use(m);
  q.box(0.085, 0.09, 0.0462, 0.05, 0.007, 0.002);
  q.pop();
  q.build(w.scene);
  w.obj.radio = { p: V(p[0], p[1] + 0.1, p[2]), dial: m };
}
/** her corner: the machine, a little lamp, thread, the pedal, and a shelf above it */
export function sewing(w: World) {
  const b = w.b,
    S = print(),
    H = 0.74;
  N.table(w, [-1.27, 0, -1.08, -PI / 2], 1.02, 0.5, H, '#9a6438');
  at(b, [-1.25, H, -1.0, -PI / 2], () => {
    /* bed, pillar, arm, head; black enamel with a gold line round it, 1962 */
    b.use(gloss(), '#1d2523');
    b.box(0, 0, 0, 0.42, 0.034, 0.18, { r: 0.012 });
    b.box(0.14, 0.03, -0.01, 0.075, 0.2, 0.09, { r: 0.022 });
    b.box(-0.01, 0.19, -0.01, 0.36, 0.075, 0.075, { r: 0.03 });
    b.box(-0.155, 0.1, -0.01, 0.062, 0.13, 0.068, { r: 0.02 });
    b.use(chrome(), '#d8b860');
    b.box(-0.01, 0.2, 0.0285, 0.27, 0.003, 0.001);
    b.box(-0.01, 0.248, 0.0285, 0.27, 0.003, 0.001);
    b.box(0, 0.012, 0.0905, 0.36, 0.003, 0.001);
    b.use(chrome(), '#c8ccc8');
    b.bar(-0.155, 0.1, -0.005, -0.155, 0.042, -0.005, 0.0035, 6);
    b.box(-0.155, 0.036, 0.002, 0.018, 0.006, 0.026);
    b.push()
      .t(0.18, 0.2, -0.01)
      .rz(-PI / 2);
    b.cyl(0, 0, 0, 0.052, 0.05, 0.02, 22);
    b.pop();
    b.bar(0.06, 0.264, -0.01, 0.06, 0.32, -0.01, 0.003, 5);
    b.use(paint(), '#d8903a');
    b.cyl(0.06, 0.27, -0.01, 0.016, 0.014, 0.036, 12);
    S.pic(b, 'plate', 0.0, 0.224, 0.0292, 0.13, 0.036);
    /* what is under the needle: more of the same cloth, going to be curtains for the boy's room, which he does not know yet */
    b.use(tint(), '#ffffff');
    b.surf(
      8,
      12,
      (u, v) => {
        const s = v * 0.72,
          fl = Math.min(s, 0.3);
        return [
          -0.19 + (u - 0.5) * 0.3 + 0.02 * Math.sin(v * 7),
          0.04 - (s > 0.3 ? s - 0.3 : 0) + 0.006 * Math.sin(u * 11 + v * 5) * (s > 0.1 ? 1 : 0),
          -0.1 + fl + 0.012 * Math.sin(u * 14) * (s > 0.3 ? 1 : 0),
        ];
      },
      { flip: true, us: 0.55, vs: 1.3 },
    );
  });
  w.obj.sewing = V(-1.25, 0.95, -1.0);
  /* scissors, a jar of buttons, chalk, a tomato full of pins */
  b.use(china(), '#c23a28');
  b.sphere(-1.38, H + 0.03, -1.44, 0.04, 0.03, 0.04, 14, 8);
  b.use(paint(), '#4a7a3a');
  b.sphere(-1.38, H + 0.058, -1.44, 0.02, 0.006, 0.02, 8, 4);
  const r = rng(62);
  for (let i = 0; i < 9; i++) {
    const a = r() * TAU,
      q = r.r(0.01, 0.033);
    b.use(chrome(), '#d8dcdc');
    b.bar(
      -1.38 + Math.sin(a) * q,
      H + 0.045,
      -1.44 + Math.cos(a) * q,
      -1.38 + Math.sin(a) * q * 1.5,
      H + 0.08,
      -1.44 + Math.cos(a) * q * 1.5,
      0.0009,
      3,
    );
    b.use(china(), r.pick(['#efe6d0', '#e9b44c', '#3f8480']));
    b.sphere(-1.38 + Math.sin(a) * q * 1.5, H + 0.081, -1.44 + Math.cos(a) * q * 1.5, 0.0032, 0.0032, 0.0032, 5, 4);
  }
  b.use(chrome(), '#b8bcbc');
  b.push()
    .t(-1.42, H + 0.004, -1.28)
    .ry(0.7);
  b.box(0.04, 0, 0.004, 0.1, 0.004, 0.012);
  b.box(0.04, 0.003, -0.002, 0.1, 0.004, 0.012);
  b.use(black(), '#1c1a18');
  for (const s of [1, -1])
    b.tube(
      Array.from({ length: 9 }, (_, i) => [-0.045 + Math.cos((i / 8) * TAU) * 0.026, 0.005, s * 0.02 + Math.sin((i / 8) * TAU) * 0.017]),
      0.004,
      5,
      false,
    );
  b.pop();
  b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' }), '#d8e4e0');
  b.cyl(-1.14, H, -1.5, 0.045, 0.045, 0.1, 16);
  for (let i = 0; i < 26; i++) {
    b.use(china(), r.pick(['#c8552c', '#e9b44c', '#3f8480', '#efe6d0', '#5a3a4a']));
    b.sphere(-1.14 + r.r(-0.03, 0.03), H + 0.012 + r() * 0.05, -1.5 + r.r(-0.03, 0.03), 0.009, 0.004, 0.009, 6, 4);
  }
  /* pedal and its cord */
  b.use(black(), '#26241f');
  b.push()
    .t(-1.5, 0.004, -1.0)
    .ry(-PI / 2)
    .rx(0.14);
  b.box(0, 0, 0, 0.13, 0.03, 0.19, { r: 0.01 });
  for (let i = 0; i < 6; i++) b.box(0, 0.031, -0.065 + i * 0.026, 0.1, 0.004, 0.008);
  b.pop();
  b.tube(
    [
      [-1.4, 0.02, -1.0],
      [-1.2, 0.008, -0.9],
      [-1.02, 0.008, -0.74],
      [-1.0, 0.3, -0.72],
    ],
    0.004,
    5,
    false,
  );
  w.obj.pedal = V(-1.5, 0.05, -1.0);
  N.stool(w, [-1.72, 0, -1.02, 0], 0.47);
  /* a basket of paper, laths and offcuts: what is left of forty houses */
  b.use(wood(), '#b88a54');
  b.cyl(-1.18, 0, -1.72, 0.13, 0.17, 0.26, 18, { cap: false });
  b.cyl(-1.18, 0.02, -1.72, 0.13, 0.13, 0, 18);
  for (let i = 0; i < 9; i++) {
    b.use(i % 2 ? wood() : paint(), i % 2 ? '#e0c090' : r.pick(['#ecd7a6', '#e4caa4']));
    const a = r() * TAU;
    if (i % 2)
      b.bar(
        -1.18 + Math.sin(a) * 0.05,
        0.03,
        -1.72 + Math.cos(a) * 0.05,
        -1.18 + Math.sin(a) * 0.15,
        r.r(0.42, 0.62),
        -1.72 + Math.cos(a) * 0.15,
        0.004,
        4,
      );
    else {
      b.push()
        .t(-1.18 + Math.sin(a) * 0.07, 0.05, -1.72 + Math.cos(a) * 0.07)
        .rz(0.3 * Math.sin(a))
        .rx(0.3 * Math.cos(a));
      b.cyl(0, 0, 0, 0.022, 0.022, r.r(0.3, 0.42), 9);
      b.pop();
    }
  }
  // ---- the shelf over it
  b.use(wood(), '#b8804c');
  b.box(-1.08, 1.44, -1.08, 0.19, 0.026, 1.06, { r: 0.004 });
  for (const z of [-1.5, -0.66]) b.box(-1.03, 1.33, z, 0.09, 0.11, 0.022);
  /* the card. It is two weeks old today */
  {
    const q = new Builder(),
      g = new THREE.Group();
    q.use(paint(), '#f4ecd8');
    q.push().rx(-0.09);
    q.box(0, 0, -0.001, 0.125, 0.17, 0.0016);
    S.pic(q, 'card', 0, 0.085, 0.0002, 0.125, 0.17);
    q.push().t(-0.0625, 0, 0).ry(0.62);
    q.use(paint(), '#f4ecd8');
    q.box(0.0625, 0, -0.002, 0.125, 0.17, 0.0016);
    q.pop();
    q.pop();
    q.build(g);
    g.position.set(-1.08, 1.4665, -1.3);
    g.rotation.y = -PI / 2 - 0.22;
    g.traverse((o) => (o.matrixAutoUpdate = true));
    w.scene.add(g);
    w.obj.cardCard = g;
  }
  w.obj.card = V(-1.1, 1.55, -1.3);
  /* a jug with the last flowers in Marrow, from Rose, who does not usually give them away */
  b.use(china(), '#e9e0c8');
  b.lathe(
    -1.08,
    1.466,
    -1.5,
    [
      [0.035, 0],
      [0.05, 0.03],
      [0.045, 0.08],
      [0.028, 0.11],
      [0.034, 0.13],
    ],
    16,
  );
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU,
      x = -1.08 + Math.sin(a) * 0.055,
      z = -1.5 + Math.cos(a) * 0.055,
      y = 1.67 + (i % 3) * 0.026;
    b.use(paint(), '#5a6a34');
    b.bar(-1.08, 1.58, -1.5, x, y, z, 0.0026, 4);
    b.use(fabric(), ['#d8782a', '#e9b44c', '#a8402a'][i % 3]);
    b.sphere(x, y + 0.008, z, 0.028, 0.019, 0.028, 10, 6);
  }
  /* spools in a row, by colour, because of course */
  ['#a8402a', '#c8552c', '#d8903a', '#e9b44c', '#7a8a4a', '#3f8480', '#2f5a6a', '#4a3a5a', '#efe6d0'].forEach((c, i) => {
    b.use(wood(), '#d8b888');
    b.cyl(-1.06, 1.466, -1.06 + i * 0.046, 0.016, 0.016, 0.004, 10);
    b.cyl(-1.06, 1.506, -1.06 + i * 0.046, 0.016, 0.016, 0.004, 10);
    b.use(fabric(), c);
    b.cyl(-1.06, 1.47, -1.06 + i * 0.046, 0.0145, 0.0145, 0.036, 10);
  });
}
/** what the two of them have been doing at the table since school was out */
export function bench(w: World) {
  const b = w.b,
    S = print(),
    H = 0.75;
  N.table(w, [-3.15, 0, -2.0, 0], 1.5, 0.92, H, '#a8703e');
  for (const [dx, dz, a, c] of [
    [-0.45, 0.68, PI, '#c8552c'],
    [0.4, 0.7, PI + 0.15, '#3f8480'],
    [-0.42, -0.7, 0.05, '#3f8480'],
    [0.44, -0.68, 0, '#c8552c'],
  ] as [number, number, number, string][])
    N.chair(w, [-3.15 + dx, 0, -2.0 + dz, a], '#a8703e', c);
  /* brown paper over the good table */
  b.use(mat('kraft', { rough: 1 }), '#d8c09a');
  b.push()
    .t(-3.12, H + 0.0008, -1.99)
    .ry(0.03);
  b.box(0, 0, 0, 1.24, 0.002, 0.78);
  b.pop();
  S.lie(b, 'plan', -2.63, H + 0.0045, -2.18, 0.24, 0.165, 0.35 + PI);
  S.lie(b, 'list', -3.24, H + 0.0045, -1.74, 0.2, 0.272, -0.12);
  /* lamp cord: one long green line with a socket every so often, going round the table and over the edge */
  b.use(black(), '#26382c');
  const pts: number[][] = [];
  for (let i = 0; i <= 64; i++) {
    const t = i / 64;
    pts.push([
      -3.68 + 1.02 * t + 0.09 * Math.sin(t * 13),
      H + 0.007 + 0.004 * Math.abs(Math.sin(t * 40)),
      -2.12 + 0.13 * Math.sin(t * 9 + 1) + 0.06 * Math.sin(t * 27),
    ]);
  }
  b.tube(pts, 0.0036, 5, false);
  b.tube(
    [
      [-3.68, H + 0.007, -2.07],
      [-3.86, H + 0.007, -2.1],
      [-3.915, H - 0.03, -2.11],
      [-3.93, 0.4, -2.14],
      [-3.95, 0.02, -2.2],
      [-4.2, 0.008, -2.2],
    ],
    0.0036,
    5,
    false,
  );
  for (const i of [12, 26, 40, 54]) {
    const p = pts[i],
      a = Math.atan2(pts[i + 1][0] - p[0], pts[i + 1][2] - p[2]);
    b.push()
      .t(p[0], H + 0.006, p[2])
      .ry(a);
    b.use(black(), '#1c1a18');
    b.push().rx(PI / 2);
    b.cyl(0, -0.02, -0.012, 0.014, 0.012, 0.04, 10);
    b.pop();
    b.use(china(), i === 26 ? '#ffe9b8' : '#f4efe0');
    b.sphere(0, 0.012, 0.036, 0.014, 0.014, 0.019, 10, 7);
    b.pop();
  }
  /* pliers, screwdriver, a roll of black tape, a coffee tin of bulbs */
  b.use(chrome(), '#a8acac');
  b.push()
    .t(-3.5, H + 0.008, -2.33)
    .ry(1.2);
  b.box(0, 0, 0.045, 0.02, 0.012, 0.06, { r: 0.004 });
  b.use(gloss(), '#c8402c');
  for (const s of [1, -1])
    b.tube(
      [
        [0, 0.006, 0.01],
        [s * 0.022, 0.006, -0.04],
        [s * 0.018, 0.006, -0.1],
      ],
      0.0065,
      6,
    );
  b.pop();
  b.push()
    .t(-3.28, H + 0.012, -2.35)
    .ry(-0.9);
  b.use(gloss(), '#e9a62c');
  b.push().rx(PI / 2);
  b.cyl(0, 0, 0, 0.011, 0.013, 0.09, 8);
  b.use(chrome(), '#c0c4c4');
  b.cyl(0, 0.09, 0, 0.003, 0.003, 0.09, 6);
  b.pop();
  b.pop();
  b.use(black(), '#141210');
  b.lathe(
    -3.02,
    H,
    -2.35,
    [
      [0.018, 0],
      [0.034, 0],
      [0.034, 0.018],
      [0.018, 0.018],
      [0.018, 0],
    ],
    18,
  );
  b.use(chrome(), '#b8b4a8');
  b.cyl(-2.58, H, -2.33, 0.052, 0.052, 0.13, 20, { cap: false });
  b.cyl(-2.58, H + 0.002, -2.33, 0.05, 0.05, 0, 20);
  b.use(gloss(), '#3a6a4a');
  b.cyl(-2.58, H + 0.02, -2.33, 0.0528, 0.0528, 0.09, 20, { cap: false });
  for (let i = 0; i < 9; i++) {
    b.use(china(), '#fbf4e0');
    b.sphere(-2.58 + Math.sin(i * 2.4) * 0.03, H + 0.125 + (i % 3) * 0.008, -2.33 + Math.cos(i * 2.4) * 0.03, 0.015, 0.019, 0.015, 9, 6);
  }
  /* what you need to paint a name: three jars, a brush, and somebody who does not say anything */
  for (const [x, z, c] of [
    [-2.5, -1.72, '#7a2f22'],
    [-2.44, -1.79, '#d9962e'],
    [-2.53, -1.81, '#2f5a5a'],
  ] as [number, number, string][]) {
    b.use(mat(null, { rough: 0.05, transparent: true, opacity: 0.42, env: 2.4, key: 'tumbler' }), '#d8e4e0');
    b.cyl(x, H, z, 0.024, 0.024, 0.045, 12);
    b.use(gloss(), c);
    b.cyl(x, H + 0.002, z, 0.021, 0.021, 0.024, 12);
  }
  b.use(wood(), '#c89a5a');
  b.bar(-2.5, H + 0.02, -1.72, -2.46, H + 0.15, -1.66, 0.003, 5);
  /* the tester: a switch, a bulb and a bell on a board. It has settled every argument since 1983 */
  at(b, [-3.62, H, -1.72, 0.25], () => {
    b.use(wood(), '#8a5a34');
    b.box(0, 0, 0, 0.16, 0.018, 0.1, { r: 0.004 });
    b.use(black(), '#1c1a18');
    b.cyl(-0.045, 0.018, 0, 0.02, 0.018, 0.022, 12);
    b.box(0.045, 0.018, 0.012, 0.03, 0.016, 0.045);
    b.use(chrome(), '#c8a45a');
    b.box(0.045, 0.034, 0.02, 0.008, 0.022, 0.006);
    for (const s of [1, -1]) b.cyl(0.004, 0.018, s * 0.03, 0.006, 0.006, 0.014, 8);
  });
  const tb = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 9), glow('#ffc070', 6)),
    th = halo('#ffb060', 0.4, 0.8);
  {
    const c = Math.cos(0.25),
      n = Math.sin(0.25);
    tb.position.set(-3.62 - 0.045 * c, H + 0.056, -1.72 + 0.045 * n);
    th.position.copy(tb.position);
    w.scene.add(tb, th);
    const l = w.light(tb.position.x, tb.position.y + 0.05, tb.position.z, '#ffb465', 2.4, 2, { mesh: tb, halo: th, tag: 'tester', pri: 0.7 });
    l.on = false;
    w.obj.tester = { p: tb.position.clone(), l };
  }
  /* what he takes to work */
  b.push().t(-3.76, H, -2.3).ry(0.4);
  b.use(gloss(), '#3a4a44');
  b.box(0, 0, 0, 0.27, 0.13, 0.13, { r: 0.012 });
  b.push()
    .t(0, 0.13, 0)
    .rz(PI / 2)
    .t(0, 0.135, 0);
  b.pop();
  b.surf(
    1,
    10,
    (u, v) => {
      const a = v * PI;
      return [(u - 0.5) * 0.27, 0.128 + Math.sin(a) * 0.055, Math.cos(a) * 0.063];
    },
    {},
  );
  b.use(chrome(), '#c8c8c0');
  for (const s of [1, -1]) b.box(s * 0.07, 0.115, 0.066, 0.022, 0.03, 0.005);
  b.tube(
    [
      [-0.05, 0.183, 0],
      [-0.045, 0.205, 0],
      [0.045, 0.205, 0],
      [0.05, 0.183, 0],
    ],
    0.006,
    6,
  );
  b.pop();
  w.obj.lunch = V(-3.76, H + 0.15, -2.3);
}
/** four generations beside the back door, where the last of the sun gets in over the sink */
export function photographs(w: World) {
  const b = w.b,
    S = print(),
    r = rng(3),
    X = -0.98,
    fr = (n: string, z: number, y: number, W: number, H: number, col: string, m = 0.018, tilt = 0) => {
      b.push()
        .t(X, y, z)
        .ry(-PI / 2)
        .rz(tilt);
      b.use(wood(), col);
      b.box(0, -H / 2 - m, 0.009, W + m * 2, H + m * 2, 0.016, { r: 0.004 });
      S.pic(b, n, 0, 0, 0.0178, W, H);
      b.pop();
    },
    D = '#4a2e1c',
    G = '#b08a4a',
    K = '#1f1a17',
    W = '#e8dcc4';
  fr('ph 1955', -3.88, 2.15, 0.29, 0.205, D);
  fr('ph 1979', -3.47, 2.16, 0.31, 0.195, W, 0.014);
  fr('ph navy', -3.11, 2.13, 0.165, 0.215, D, 0.02);
  fr('ph 1916', -3.93, 1.77, 0.21, 0.28, G, 0.03);
  fr('ph 1948', -3.56, 1.77, 0.33, 0.246, K, 0.02);
  fr('ph wed', -3.15, 1.75, 0.215, 0.276, G, 0.02);
  fr('ph 1941', -3.95, 1.38, 0.155, 0.198, K, 0.014);
  fr('ph 1964', -3.4, 1.38, 0.175, 0.225, D, 0.016);
  fr('ph dez', -3.12, 1.41, 0.13, 0.153, W, 0.004, r.r(-0.03, 0.03));
  fr('ph car', -3.55, 1.08, 0.24, 0.163, K, 0.014);
  /* this one comes off its nail. There is a paler square behind it, and something written on its back */
  b.push()
    .t(X, 1.385, -3.68)
    .ry(-PI / 2);
  b.use(paint(), '#efc29a');
  b.box(0, -0.125, 0.0006, 0.2, 0.25, 0.0006);
  b.use(chrome(), '#8a8478');
  b.bar(0, 0.1, 0, 0, 0.104, 0.008, 0.002, 5);
  b.pop();
  {
    const q = new Builder(),
      g = new THREE.Group();
    q.use(wood(), W);
    q.box(0, -0.1295, 0.002, 0.215, 0.259, 0.014, { r: 0.004 });
    S.pic(q, 'ph baby', 0, 0, 0.0098, 0.175, 0.219);
    q.build(g);
    g.position.set(X - 0.007, 1.385, -3.68);
    g.rotation.y = -PI / 2;
    g.traverse((o) => (o.matrixAutoUpdate = true));
    w.scene.add(g);
    w.obj.babyFrame = g;
  }
  w.obj.baby = V(-1.05, 1.385, -3.68);
  w.obj.photos = V(-1.05, 1.75, -3.5);
}
/** the wall between stove and refrigerator, and what is taped to things */
export function papers(w: World) {
  const b = w.b,
    S = print();
  /* the calendar hangs from a nail */
  b.push()
    .t(-4.92, 1.52, -1.47)
    .ry(PI / 2);
  b.use(chrome(), '#8a8478');
  b.bar(0, 0.262, 0, 0, 0.262, 0.02, 0.003, 5);
  b.use(paint(), '#e8dfc8');
  b.box(0, -0.235, 0.003, 0.33, 0.47, 0.006);
  S.pic(b, 'cal', 0, 0, 0.0068, 0.33, 0.466);
  b.pop();
  w.obj.calendar = V(-4.86, 1.5, -1.47);
  /* on the refrigerator */
  at(b, [-4.6, 0, -0.72, PI / 2], () => {
    S.pic(b, 'plan', 0.12, 1.02, 0.3335, 0.2, 0.136);
    S.pic(b, 'paper', -0.06, 1.42, 0.3335, 0.15, 0.198);
    for (const [x, y, c] of [
      [0.12, 1.08, '#c8552c'],
      [-0.06, 1.5, '#3f8480'],
      [0.05, 1.5, '#e9b44c'],
    ] as [number, number, string][]) {
      b.use(gloss(), c);
      b.box(x, y, 0.337, 0.022, 0.022, 0.008, { r: 0.003 });
    }
  });
  /* the frame of the hall door has been measuring children since before the Whitlocks */
  b.push()
    .t(-0.9 - 0.107, 1.12, -1.89)
    .ry(-PI / 2);
  S.pic(b, 'heights', 0, 0, 0.001, 0.086, 0.86);
  b.pop();
  w.obj.heights = V(-1.02, 1.2, -1.89);
  /* outlets. Every one of them has been opened, looked at, sighed at and closed again */
  for (const [x, y, z, a] of [
    [-3.9, 1.12, -4.12, 0],
    [-2.62, 1.12, -4.12, 0],
    [-0.98, 0.32, -0.72, -PI / 2],
  ]) {
    b.push().t(x, y, z).ry(a);
    b.use(china(), '#f0e8d4');
    b.box(0, -0.058, 0.003, 0.072, 0.116, 0.006, { r: 0.002 });
    b.use(black(), '#2a2620');
    for (const s of [1, -1]) for (const q of [1, -1]) b.box(q * 0.009, s * 0.026 - 0.006, 0.0063, 0.003, 0.012, 0.001);
    S.pic(b, 'ok', 0.0, -0.082, 0.004, 0.05, 0.03);
    b.pop();
  }
}
/** a clock whose hands can be moved, because the scene takes longer than it looks. `face` draws the dial, 1 m wide, facing +z */
export function wallClock(w: World, p: P4, R: number, col: string, face: (b: Builder) => void) {
  const b = w.b;
  at(b, p, () => {
    b.use(gloss(), col);
    b.push().rx(PI / 2);
    b.lathe(
      0,
      0,
      0,
      [
        [R + 0.022, 0],
        [R + 0.022, 0.03],
        [R + 0.01, 0.042],
        [R, 0.036],
        [R, 0.028],
        [0.001, 0.028],
      ],
      30,
    );
    b.pop();
    b.push()
      .t(0, 0, 0.0295)
      .s(R * 2);
    face(b);
    b.pop();
  });
  const hand = (l: number, t: number, z: number) => {
    const q = new Builder();
    q.use(black(), '#1c1712');
    q.box(0, -l * 0.16, z, t, l * 1.16, 0.002);
    const g = new THREE.Group();
    q.build(g);
    g.position.set(p[0], p[1], p[2]);
    g.rotation.y = p[3];
    const in_ = new THREE.Group();
    in_.add(...g.children);
    g.add(in_);
    w.scene.add(g);
    in_.traverse((o: any) => {
      o.castShadow = false;
      o.matrixAutoUpdate = true;
    });
    return in_;
  };
  const H = hand(R * 0.56, R * 0.085, 0.034),
    M = hand(R * 0.82, R * 0.05, 0.037);
  return (h: number, m: number) => {
    H.rotation.z = -(((h % 12) + m / 60) / 12) * TAU;
    M.rotation.z = -(m / 60) * TAU;
  };
}

// What nobody built: trees, grass, leaves in the gutters, the lake, the hills all round it, smoke, mist.
import * as THREE from 'three';
import { mat, U, FOG_PARS } from '../../gfx/materials';
import { lake } from '../../gfx/sky';
import { mist, motes, softTex } from '../../gfx/fx';
import { oreDock } from '../../kit/landmarks';
import { E } from '../../core/engine';
import { farOf, waterOf } from './sky';
import { height, HOUSES, run, type Town } from './plan';
import { onPath } from './ground';
import { clamp, fbm, lerp, noise2, rng, smooth, TAU } from '../../core/util';
import type { LightDef } from '../../core/world';
/** is something standing here already? */
export const kept = (T: Town, x: number, z: number, m = 0) => T.keep.some((k) => x > k[0] - m && x < k[2] + m && z > k[1] - m && z < k[3] + m);
/** A tree for the distance: the same leaves, a sixth of the triangles. Nobody can tell from thirty meters; from five anybody can */
export function far(T: Town, k: 'p' | 'b' | 'm', x: number, z: number, h: number, seed: number) {
  const fl = T.fl as any,
    r = rng(seed * 97 + 11),
    y = height(x, z),
    b = T.b,
    q = lerp(0.75, 1, clamp(fl.dens));
  if (k === 'p') {
    b.use(mat('bark'), '#7a6454').cyl(x, y - 0.4, z, h * 0.02, 0.03, h, 5, { cap: false });
    const n = Math.round(h * 0.72 * q);
    for (let i = 0; i < n; i++) {
      const t = i / n,
        R = lerp(h * 0.24, 0.5, Math.pow(t, 0.85)),
        m = Math.round(lerp(8, 4, t)),
        c0 = r.r(0.75, 1.15);
      for (let j = 0; j < m; j++) {
        const a = (j / m) * TAU + i * 1.7 + r.r(-0.2, 0.2),
          L = R * r.r(0.85, 1.15);
        fl.add(
          'pine',
          x + Math.sin(a) * L * 0.44,
          y + h * lerp(0.12, 0.96, t) - L * 0.18,
          z + Math.cos(a) * L * 0.44,
          L * 1.45,
          L * 1.25,
          [1.12 + r.r(-0.1, 0.18), a, r.r(-0.15, 0.15)],
          new THREE.Color(r.pick(['#2f4a34', '#3a5a3c', '#28402f'])).multiplyScalar(c0),
        );
      }
    }
  } else {
    const birch = k === 'b';
    b.use(mat(birch ? 'birch' : 'bark'), birch ? '#ffffff' : '#9a8672').cyl(x, y - 0.4, z, h * (birch ? 0.014 : 0.024), h * 0.007, h * 0.8, 5, {
      cap: false,
    });
    if (birch && r() < 0.6) b.bar(x, y, z, x + r.r(-0.9, 0.9), y + h * 0.7, z + r.r(-0.9, 0.9), h * 0.009, 5);
    const pal = birch
      ? ['#e8b93a', '#d9a02a', '#f2cf5c', '#c98c22']
      : r.pick([
          ['#d9651f', '#e8852a', '#c4481c'],
          ['#e0a02c', '#d9861f', '#f0bb45'],
          ['#b8381f', '#d2521f', '#9c2c1c'],
          ['#c98a2a', '#a8842c', '#d9a03a'],
        ]);
    fl.crown(
      birch ? 'birch' : 'maple',
      x,
      y + h * 0.66,
      z,
      h * (birch ? 0.21 : 0.33),
      h * 0.33,
      Math.round((birch ? 42 : 54) * q),
      h * (birch ? 0.17 : 0.2),
      pal,
      r,
    );
  }
  T.w.phys.cyl(x, z, h * 0.022, y - 1, y + 4, { nocam: true });
}
export function nature(T: Town) {
  const { w, fl, v, day } = T,
    r = rng(1986);
  // ---- trees that people planted
  const under: number[][] = [];
  let sd = 400;
  const tree = (x: number, z: number, k: string, h: number) => {
    if (kept(T, x, z, 0.4)) return;
    sd++;
    if (k === 'm') {
      fl.maple(x, z, { h, seed: sd });
      under.push([x, z]);
    } else if (k === 'b') fl.birch(x, z, { h, seed: sd });
    else fl.pine(x, z, { h, seed: sd });
  };
  /* one between every two houses, on the road side */
  for (const x of [-57, -39.6, -21.4, -2.4, 16.8, 36, 54.6, 92.4, 111.4]) tree(x, 31.4 + r.r(-0.5, 0.5), 'm', r.r(7, 9.5));
  for (const [x, z] of [[-43, 13], [-28, 14.6], [-9, 13.4], [3, 20], [20.6, 13], [31, 19], [50, 14.2], [111, 14], [-90, 14]]) tree(x, z, 'm', r.r(6.5, 9)); // prettier-ignore
  /* the shore, where there is no harbor */
  for (let x = -112; x < 132; x += 15) if (x < -25 || x > 60) tree(x + r.r(-3, 3), 51.6, r() < 0.5 ? 'b' : 'm', r.r(6.5, 9));
  /* both ends of town */
  for (let i = 0; i < 44; i++) {
    const x = r() < 0.5 ? r.r(-118, -72) : r.r(115, 148),
      z = r.r(-34, 19),
      k = r();
    if (!kept(T, x, z, 1.5)) far(T, k < 0.4 ? 'p' : k < 0.7 ? 'b' : 'm', x, z, r.r(7, 13), 700 + i);
  }
  HOUSES.forEach((x, i) => {
    if (i === 6) return; /* the Brandts' beds are bare */
    for (const k of [-3.6, 3.8]) if (!kept(T, x + k, 32.5) || i !== 2) fl.bush(x + k, 32.5, { r: 0.5, seed: x + k });
  });
  // ---- grass
  const road = (x: number) => Math.abs(x + 66) < 4 || Math.abs(x - 84) < 4;
  fl.grass([-116, 10, 134, 33.4], 3300, (x, z) => HOUSES.some((q) => Math.abs(x - q) < 5.4 && z > 19 && z < 33) || road(x));
  fl.grass([-116, 50, -24, 53], 500, () => false);
  fl.grass([60, 50, 134, 53], 380, () => false);
  /* the ski run: straw, knee high, bent to one side */
  fl.grass(
    [-52, -96, 62, -36],
    3000,
    (x, z) => run(x, z) < 0.4 || onPath(x, z) < 1.1 || kept(T, x, z),
    ['#b09a58', '#a88a4c', '#c4aa6a', '#8f8048'],
    0.55,
    'weed',
  );
  fl.grass([-116, -112, 146, -34], 1500, (x, z) => run(x, z) > 0.4 || road(x) || onPath(x, z) < 1.2 || kept(T, x, z));
  fl.grass([-103, -34, -70, 34], 420, (x, z) => kept(T, x, z));
  fl.grass([56, -3, 82, 22], 420, (x, z) => (Math.abs(x - 63) < 5 && Math.abs(z - 12.6) < 3) || Math.hypot(x - 74.2, z - 2.2) < 1.8);
  // ---- leaves: under the trees, and swept against the curbs by the wind
  fl.litter([-110, 9, 130, 49], 2900, () => false, under);
  for (const z of [-16.5, -7.6]) fl.litter([-60, z - 0.34, 79, z + 0.3], 330);
  fl.litter([-60, -16, 79, -8], 260);
  fl.litter([-60, -20, 79, -17], 160);
  fl.litter([-60, -7, 55, -4], 120);
  fl.litter([-61, 5, 55, 9], 200);
  fl.done();
  water(T);
  horizon(T);
  chimneys(T);
  // ---- air
  const [, , mc, mk] = farOf(v, day);
  w.scene.add(mist(18, [-100, 58, 130, 90], 0.2, 18, mc, mk, 6));
  const lf = motes(120, [26, 9, 26], {
    c: '#d98a3a',
    size: 0.09,
    vel: [0.7, -0.55, 0.25],
    swirl: 0.8,
    kind: 'leaf',
    op: T.sun || v === 'dusk' ? 1 : 0.45,
  });
  w.scene.add(lf);
  w.ups.push(() => {
    lf.follow(E.cam.position);
    lf.visible = !w.here?.interior;
  });
  /* Wednesday: it has rained since four in the morning. `w.obj.rain.on = false` ends it */
  if (day === 'wed' && T.sun) {
    const rn = motes(460, [16, 9, 16], { c: '#c2ccd2', size: 0.03, vel: [0.9, -8.4, 0.4], swirl: 0, kind: 'rain', op: 0.4 }),
      rain = (w.obj.rain = { on: true });
    w.scene.add(rn);
    w.ups.push(() => {
      rn.visible = rain.on && !w.here?.interior;
      rn.follow(E.cam.position);
    });
  }
}

// ---------------------------------------------------------------- the lake
function water(T: Town) {
  const { w, v, day } = T,
    y = -1.15,
    /* the lamps along the shore stand on their heads in it */
    lamps = [...(w.obj.lamps as LightDef[])].filter((l) => l.p.z > 30 && l.p.x > -70 && l.p.x < 90).slice(0, 8),
    bs = w.lights.find((l) => l.tag === 'bandstand'),
    dk = w.lights.find((l) => l.tag === 'dock'),
    ex = w.obj.extraLamp?.light as LightDef | undefined,
    A = [...lamps, bs, dk, ex && ex.p.z > 30 ? ex : undefined].filter((l): l is LightDef => !!l),
    lk = lake(900, 420, { ...waterOf(v, day), lamps: A.map((l) => [l.p.x, l.p.y + 0.2, l.p.z, 0, 0, 0]) });
  /* fine where it meets the stones, coarse where it is only water: a tenth of the triangles */
  const zs = [...Array.from({ length: 19 }, (_, i) => 48 + i * 1.8), 86, 98, 120, 160, 230, 330, 474],
    nx = 116,
    at = (i: number) => (i < 1 ? -430 : i < 2 ? -240 : i > nx - 1 ? 470 : i > nx - 2 ? 260 : -130 + ((i - 2) * 280) / (nx - 4)),
    g = new THREE.BufferGeometry(),
    p: number[] = [],
    d: number[] = [],
    ix: number[] = [];
  for (const z of zs)
    for (let i = 0; i <= nx; i++) {
      const x = at(i);
      p.push(x, 0, z);
      d.push(z > 84 ? 9 : y - height(x, z));
    }
  for (let j = 0; j < zs.length - 1; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i,
        c = a + nx + 1;
      ix.push(a, c, a + 1, a + 1, c, c + 1);
    }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('aD', new THREE.Float32BufferAttribute(d, 1));
  g.setIndex(ix);
  lk.geometry.dispose();
  lk.geometry = g;
  lk.position.set(0, y, 0);
  lk.frustumCulled = true;
  w.scene.add(lk);
  const c = (lk.material as THREE.ShaderMaterial).uniforms.uLC.value as THREE.Color[];
  w.ups.push(() => A.forEach((l, i) => c[i].copy(l.c).multiplyScalar(l.on ? 1.15 * (l.v ?? 1) : 0)));
  T.w.obj.lake = lk;
}

// ---------------------------------------------------------------- all round
/** a wooded ridge seen from far away: a ragged edge of spruce, darker towards its foot */
function ridge(T: Town, o: { R: number; a0: number; a1: number; h: number; y: number; seed: number; col: string; tip?: number; n?: number }) {
  const b = T.b,
    ch = b.chunk,
    cs = b.cast,
    n = o.n ?? 260;
  b.chunk = 0;
  b.cast = false;
  b.use(mat(null, { rough: 1, key: 'hills', side: THREE.DoubleSide }), o.col);
  b.surf(n, 2, (u, k) => {
    const a = lerp(o.a0, o.a1, u),
      e = smooth(0, 0.16, u) * smooth(1, 0.84, u),
      f = fbm(u * 9 + o.seed, o.seed, 4),
      H = (o.h * (0.25 + 1.05 * f) + (o.tip ?? 1.6) * (0.35 + 0.65 * noise2(u * 40, o.seed)) * noise2(u * 700, o.seed + 3)) * e;
    return [Math.sin(a) * (o.R + k * 14), o.y + (k === 0 ? 0 : k < 0.75 ? 0.55 * H : H), Math.cos(a) * (o.R + k * 14)];
  });
  b.chunk = ch;
  b.cast = cs;
}
function horizon(T: Town) {
  const { w, v, day } = T,
    [near, back] = farOf(v, day);
  /* across the bay: the far shore, and a headland on each side */
  ridge(T, { R: 400, a0: -1.45, a1: 1.45, h: 26, y: -2, seed: 3, col: back });
  ridge(T, { R: 292, a0: -1.62, a1: -0.62, h: 17, y: -2, seed: 21, col: near, n: 170 });
  ridge(T, { R: 306, a0: 0.74, a1: 1.7, h: 15, y: -2, seed: 34, col: near, n: 170 });
  /* behind the town: more hills, higher than ours */
  ridge(T, { R: 226, a0: 1.5, a1: 4.8, h: 40, y: -2, seed: 9, col: near, tip: 2.2, n: 330 });
  ridge(T, { R: 330, a0: 1.7, a1: 4.6, h: 66, y: -2, seed: 15, col: back, tip: 1.6, n: 200 });
  oreDock(w, -150, 66, 0.32);
}

// ---------------------------------------------------------------- smoke
/** one draw for every chimney in town */
function chimneys(T: Town) {
  const { w, v } = T,
    late = v === 'late' || v === 'final',
    all: THREE.Vector3[] = [];
  const add = (p?: THREE.Vector3) => p && all.push(p.clone());
  /* the bakery starts at three; the sauna has been going since Friday; the Makis' stove is out */
  const C = w.obj.chimneys as THREE.Vector3[];
  C.forEach((p, i) => (late ? i % 9 === 4 : i % 3 === 1) && add(p));
  add(w.obj.sauna);
  add(w.obj.smokehouse);
  if (!late) (w.obj.houses as any[]).forEach((h, i) => i !== 2 && i !== 6 && h.smoke && add(h.smoke));
  if (!all.length) return;
  const N = 9,
    n = all.length * N,
    g = new THREE.InstancedBufferGeometry(),
    q = new THREE.PlaneGeometry(1, 1),
    a = new Float32Array(n * 3),
    k = new Float32Array(n * 2),
    r = rng(88);
  g.index = q.index;
  g.setAttribute('position', q.attributes.position);
  g.setAttribute('uv', q.attributes.uv);
  all.forEach((p, i) => {
    for (let j = 0; j < N; j++) {
      a.set([p.x, p.y, p.z], (i * N + j) * 3);
      k.set([j / N + i * 0.37, r()], (i * N + j) * 2);
    }
  });
  g.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 3));
  g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 2));
  g.instanceCount = n;
  const night = !T.sun && v !== 'dusk',
    m = new THREE.ShaderMaterial({
      uniforms: {
        ...U,
        uC: { value: new THREE.Color(night ? '#46506a' : v === 'dusk' ? '#8a7f94' : '#dfe2e4') },
        uOp: { value: night ? 0.2 : 0.34 },
        tM: { value: softTex() },
      } as any,
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 aP;attribute vec2 aK;uniform float uTime,uWind;varying vec2 vU;varying float vF;varying vec3 vWP;
       void main(){float t=fract(aK.x+uTime*.055),s=.35+t*2.6;vec3 p=aP;p.y+=t*4.6-1.1*t*t;p.x+=(t*t*4.6+.25*sin(t*9.+aK.y*20.))*(.5+.5*uWind);p.z+=t*1.1+.2*cos(t*8.+aK.y*30.);
        float a=aK.y*6.28+t*1.4;vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy;vec4 w=viewMatrix*vec4(p,1.);vF=smoothstep(0.,.08,t)*pow(1.-t,1.5)*smoothstep(1.,5.,-w.z);w.xy+=q*s;vU=uv;vWP=p;gl_Position=projectionMatrix*w;}`,
      fragmentShader: `varying vec2 vU;varying float vF;varying vec3 vWP;uniform sampler2D tM;uniform vec3 uC;uniform float uOp;${FOG_PARS}void main(){float a=texture2D(tM,vU).a*vF*uOp;if(a<.004)discard;gl_FragColor=vec4(fogApply(uC,vWP),a);}`,
    });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  me.renderOrder = 6;
  w.scene.add(me);
}
